import { apiInitializer } from "discourse/lib/api";
import CustomHeaderLinks from "../components/custom-header-links";

function syncHeaderOffset() {
  const wrap =
    document.querySelector(".d-header-wrap") ||
    document.querySelector(".d-header");
  if (!wrap) {
    return;
  }

  const height = Math.ceil(wrap.getBoundingClientRect().height);
  if (!height) {
    return;
  }

  document.documentElement.style.setProperty("--header-offset", `${height}px`);
}

function placeLoginIcon() {
  document
    .querySelectorAll(".d-header .login-button svg.d-icon use")
    .forEach((use) => {
      const href = use.getAttribute("href") || "";
      if (href.endsWith("#header-login")) {
        return;
      }

      const next = href.includes("#")
        ? href.replace(/#[^#]*$/, "#header-login")
        : "#header-login";
      use.setAttribute("href", next);
    });
}

function syncHeaderChrome() {
  placeLoginIcon();
  syncHeaderOffset();
}

export default apiInitializer((api) => {
  api.replaceIcon("magnifying-glass", "header-search");
  api.replaceIcon("bars", "header-menu");
  api.renderInOutlet("before-header-panel", CustomHeaderLinks);

  const observeHeader = () => {
    const header = document.querySelector(".d-header");
    if (!header) {
      requestAnimationFrame(observeHeader);
      return;
    }

    syncHeaderChrome();
    const observer = new MutationObserver(() => {
      syncHeaderChrome();
    });
    observer.observe(header, { childList: true, subtree: true });

    if (window.ResizeObserver) {
      const resizeObserver = new ResizeObserver(() => syncHeaderOffset());
      resizeObserver.observe(header);
    } else {
      window.addEventListener("resize", syncHeaderOffset);
    }
  };

  api.onPageChange(() => {
    syncHeaderChrome();
  });
  observeHeader();
});
