import { apiInitializer } from "discourse/lib/api";
import CustomHeaderLinks from "../components/custom-header-links";

const PLACED_CLASS = "custom-header-sidebar-placed";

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

function clearMenuPlacement(header) {
  header
    ?.querySelectorAll(`.${PLACED_CLASS}`)
    .forEach((menu) => {
      menu.classList.remove(PLACED_CLASS);
      menu.style.removeProperty("left");
      menu.style.removeProperty("top");
    });

  header?.querySelector("#current-user")?.style.removeProperty("margin-left");
  header?.querySelector(".header-buttons")?.style.removeProperty("margin-left");
  header
    ?.querySelector(".hamburger-dropdown")
    ?.style.removeProperty("margin-left");
}

function placeMenuButton() {
  const header = document.querySelector(".d-header");
  const contents = header?.querySelector(".contents");
  // 只处理 Ember 放在 contents 里的原按钮，避免再把节点搬进图标列表。
  const menu = contents?.querySelector(":scope > .header-sidebar-toggle");
  if (!header || !contents || !menu) {
    clearMenuPlacement(header);
    return;
  }

  const user = header.querySelector("#current-user");
  const search = header.querySelector(".search-dropdown");
  const login = header.querySelector(".header-buttons");
  const hamburger = header.querySelector(".hamburger-dropdown");
  const anchor = user || search;
  if (!anchor) {
    return;
  }

  menu.classList.add(PLACED_CLASS);

  // 先脱离文档流并留出空位，再量位置，避免第一次还按左侧旧坐标摆。
  let menuWidth = Math.ceil(menu.getBoundingClientRect().width);
  if (user) {
    user.style.marginLeft = `${menuWidth}px`;
    login?.style.removeProperty("margin-left");
    hamburger?.style.removeProperty("margin-left");
  } else if (search) {
    const afterSearch = hamburger || login;
    afterSearch?.style.setProperty("margin-left", `${menuWidth}px`);
  }
  void contents.offsetWidth;

  const contentsRect = contents.getBoundingClientRect();
  menuWidth = Math.ceil(menu.getBoundingClientRect().width);
  const menuHeight = Math.ceil(menu.getBoundingClientRect().height);
  if (!menuWidth || !menuHeight) {
    return;
  }

  let left;
  if (user) {
    // 已登录时保持原来的视觉顺序：搜索、导航菜单、侧栏、头像。
    const beforeUser = hamburger || search;
    left = beforeUser
      ? beforeUser.getBoundingClientRect().right - contentsRect.left
      : user.getBoundingClientRect().left - contentsRect.left - menuWidth;
    user.style.marginLeft = `${menuWidth}px`;
  } else {
    left = search.getBoundingClientRect().right - contentsRect.left;
    const afterSearch = hamburger || login;
    afterSearch?.style.setProperty("margin-left", `${menuWidth}px`);
    user?.style.removeProperty("margin-left");
  }

  const top = Math.max(
    0,
    Math.round((contentsRect.height - menuHeight) / 2)
  );
  menu.style.left = `${Math.round(left)}px`;
  menu.style.top = `${top}px`;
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
  placeMenuButton();
  placeLoginIcon();
  syncHeaderOffset();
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

    syncHeaderChrome();
    const observer = new MutationObserver(() => {
      syncHeaderChrome();
    });
    observer.observe(header, { childList: true, subtree: true });

    if (window.ResizeObserver) {
      const resizeObserver = new ResizeObserver(() => syncHeaderChrome());
      resizeObserver.observe(header);
    } else {
      window.addEventListener("resize", syncHeaderChrome);
    }
  };

  api.onPageChange(() => {
    syncHeaderChrome();
  });
  observeHeader();
});
