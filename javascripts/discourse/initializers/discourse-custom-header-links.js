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

function placeMenuButton() {
  const header = document.querySelector(".d-header");
  const menu = header?.querySelector(".header-sidebar-toggle");
  if (!header || !menu) {
    return;
  }

  const user = header.querySelector("#current-user");
  if (user?.parentElement) {
    if (menu.nextElementSibling !== user) {
      user.parentElement.insertBefore(menu, user);
    }
    return;
  }

  const search = header.querySelector(".search-dropdown");
  const login = header.querySelector(".header-buttons");
  if (!search?.parentElement) {
    return;
  }

  if (menu.previousElementSibling !== search) {
    search.after(menu);
  }

  if (login && menu.nextElementSibling !== login) {
    menu.after(login);
  }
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

export default apiInitializer((api) => {
  api.replaceIcon("magnifying-glass", "header-search");
  api.replaceIcon("bars", "header-menu");
  api.replaceIcon("discourse-sidebar", "header-menu");
  api.renderInOutlet("before-header-panel", CustomHeaderLinks);

  const observeHeader = () => {
    const header = document.querySelector(".d-header");
    if (!header) {
      requestAnimationFrame(observeHeader);
      return;
    }

    placeMenuButton();
    placeLoginIcon();
    syncHeaderOffset();
    const observer = new MutationObserver(() => {
      placeMenuButton();
      placeLoginIcon();
      syncHeaderOffset();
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
    placeMenuButton();
    placeLoginIcon();
    syncHeaderOffset();
  });
  observeHeader();
});
