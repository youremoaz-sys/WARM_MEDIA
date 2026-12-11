(() => {
  const copy = {
    ar: { title: "رفع صورة", working: "جارٍ رفع الملف…", done: "اكتمل الرفع.", failed: "تعذر رفع الملف.", cancel: "إلغاء الرفع", close: "إغلاق", cancelled: "تم إلغاء الرفع." },
    en: { title: "Upload image", working: "Uploading file…", done: "Upload complete.", failed: "Upload failed.", cancel: "Cancel upload", close: "Close", cancelled: "Upload cancelled." },
  };
  let activeRequest = null;
  let closeTimer = null;

  function dialog() {
    let element = document.querySelector("#wm-upload-dialog");
    if (element) return element;
    element = document.createElement("div");
    element.id = "wm-upload-dialog";
    element.hidden = true;
    element.innerHTML = '<section class="wm-upload-box" role="dialog" aria-modal="true" aria-labelledby="wm-upload-title"><h2 id="wm-upload-title"></h2><p id="wm-upload-status" role="status"></p><progress id="wm-upload-progress" max="100" value="0"></progress><button type="button" class="btn ghost" id="wm-upload-cancel"></button></section>';
    document.body.append(element);
    return element;
  }

  window.wmOptimizeImage = async file => {
    if (file.type === "image/gif" || file.type === "image/avif" || typeof createImageBitmap !== "function") return file;
    const bitmap = await createImageBitmap(file);
    if (bitmap.width * bitmap.height > 40000000) {
      bitmap.close();
      throw new Error("Image dimensions exceed the supported limit.");
    }
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) {
      bitmap.close();
      throw new Error("Could not process the selected image.");
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", 0.86));
    return blob
      ? new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "image"}.webp`, { type: "image/webp" })
      : file;
  };

  window.wmUploadFile = async (client, file, path, options = {}) => {
    if (activeRequest) throw new Error("Another upload is already in progress.");
    if (!file || !path || path.split("/").some(part => !part || part === "." || part === "..")) {
      throw new Error("Invalid upload request.");
    }
    const { data, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw sessionError;
    if (!data.session) throw new Error("Sign in is required to upload files.");

    clearTimeout(closeTimer);
    closeTimer = null;
    const ui = dialog();
    const language = document.documentElement.lang === "en" ? "en" : "ar";
    const labels = copy[language];
    const title = ui.querySelector("#wm-upload-title");
    const status = ui.querySelector("#wm-upload-status");
    const progress = ui.querySelector("#wm-upload-progress");
    const cancel = ui.querySelector("#wm-upload-cancel");
    const xhr = new XMLHttpRequest();
    activeRequest = xhr;
    title.textContent = labels.title;
    status.textContent = labels.working;
    progress.value = 0;
    cancel.textContent = labels.cancel;
    ui.hidden = false;

    const finish = () => {
      if (activeRequest === xhr) activeRequest = null;
    };
    const upload = new Promise((resolve, reject) => {
      cancel.onclick = () => xhr.abort();
      xhr.open("POST", `${options.supabaseUrl}/storage/v1/object/wm-media/${path.split("/").map(encodeURIComponent).join("/")}`);
      xhr.setRequestHeader("apikey", options.publishableKey);
      xhr.setRequestHeader("Authorization", `Bearer ${data.session.access_token}`);
      xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
      xhr.setRequestHeader("x-upsert", "false");
      xhr.upload.onprogress = event => {
        if (event.lengthComputable) progress.value = Math.round(event.loaded / event.total * 100);
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(path);
          return;
        }
        let message = labels.failed;
        try {
          const response = JSON.parse(xhr.responseText);
          message = response.message || response.error || message;
        } catch {}
        reject(new Error(message));
      };
      xhr.onerror = () => reject(new Error(labels.failed));
      xhr.onabort = () => reject(new DOMException(labels.cancelled, "AbortError"));
      xhr.send(file);
    });

    try {
      const result = await upload;
      status.textContent = labels.done;
      progress.value = 100;
      cancel.textContent = labels.close;
      cancel.onclick = () => { ui.hidden = true; };
      closeTimer = setTimeout(() => {
        if (!ui.hidden) ui.hidden = true;
        closeTimer = null;
      }, 900);
      return result;
    } catch (error) {
      let message = error.message || labels.failed;
      if (error.name === "AbortError") {
        message = labels.cancelled;
        const { error: cleanupError } = await client.storage.from("wm-media").remove([path]);
        if (cleanupError) message += ` (${cleanupError.message})`;
      }
      status.textContent = message;
      cancel.textContent = labels.close;
      cancel.onclick = () => { ui.hidden = true; };
      if (error.name === "AbortError" && status.textContent !== labels.cancelled) throw new Error(status.textContent);
      throw error;
    } finally {
      finish();
    }
  };
})();
