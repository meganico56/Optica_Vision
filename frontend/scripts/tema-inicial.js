(function () {
  const temas = [
    localStorage.getItem("pub_theme"),
    localStorage.getItem("bv-theme"),
    localStorage.getItem("bv_admin_theme"),
    localStorage.getItem("theme"),
  ];
  const tema =
    temas.find((valor) => valor === "dark" || valor === "light") || "light";
  const esOscuro = tema === "dark";

  document.documentElement.classList.toggle("dark-mode", esOscuro);
  document.documentElement.classList.toggle("light-mode", !esOscuro);
})();
