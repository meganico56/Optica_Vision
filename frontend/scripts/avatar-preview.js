(function () {
  "use strict";

  const dialog = document.getElementById("avatarPreview");
  const previewImage = document.getElementById("avatarPreviewImage");
  const closeButton = document.getElementById("avatarPreviewClose");
  if (!dialog || !previewImage || !closeButton) return;

  function cerrarVista() {
    if (typeof dialog.close === "function" && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
      dialog.classList.remove("avatar-preview-fallback");
    }
  }

  function ampliarAvatar(avatar) {
    const imagen = avatar.querySelector("img");
    if (imagen) {
      const copia = imagen.cloneNode();
      copia.alt = "Foto de perfil ampliada";
      previewImage.replaceChildren(copia);
      previewImage.classList.add("has-photo");
    } else {
      previewImage.textContent = avatar.textContent.trim() || "?";
      previewImage.classList.remove("has-photo");
    }

    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.classList.add("avatar-preview-fallback");
      dialog.setAttribute("open", "");
    }
  }

  const avatares = [
    document.getElementById("profileAvatarLarge"),
    document.querySelector("#adminAvatar[type='button']"),
  ];
  avatares.filter(Boolean).forEach((avatar) => {
    avatar.addEventListener("click", () => ampliarAvatar(avatar));
  });

  closeButton.addEventListener("click", cerrarVista);
  dialog.addEventListener("click", (evento) => {
    if (evento.target === dialog) cerrarVista();
  });
  dialog.addEventListener("close", () => {
    previewImage.replaceChildren();
    previewImage.classList.remove("has-photo");
    dialog.classList.remove("avatar-preview-fallback");
  });
})();
