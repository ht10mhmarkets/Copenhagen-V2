(function () {
  'use strict';

  // Key map
  const ENTER = 13;
  const ESCAPE = 27;

  function toggleNavigation(toggle, menu) {
    const isExpanded = menu.getAttribute("aria-expanded") === "true";
    menu.setAttribute("aria-expanded", !isExpanded);
    toggle.setAttribute("aria-expanded", !isExpanded);
  }

  function closeNavigation(toggle, menu) {
    menu.setAttribute("aria-expanded", false);
    toggle.setAttribute("aria-expanded", false);
    toggle.focus();
  }

  // Navigation

  window.addEventListener("DOMContentLoaded", () => {
    const menuButton = document.querySelector(".header .menu-button-mobile");
    const menuList = document.querySelector("#user-nav-mobile");

    menuButton.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleNavigation(menuButton, menuList);
    });

    menuList.addEventListener("keyup", (event) => {
      if (event.keyCode === ESCAPE) {
        event.stopPropagation();
        closeNavigation(menuButton, menuList);
      }
    });

    // Toggles expanded aria to collapsible elements
    const collapsible = document.querySelectorAll(
      ".collapsible-nav, .collapsible-sidebar"
    );

    collapsible.forEach((element) => {
      const toggle = element.querySelector(
        ".collapsible-nav-toggle, .collapsible-sidebar-toggle"
      );

      element.addEventListener("click", () => {
        toggleNavigation(toggle, element);
      });

      element.addEventListener("keyup", (event) => {
        console.log("escape");
        if (event.keyCode === ESCAPE) {
          closeNavigation(toggle, element);
        }
      });
    });

    // If multibrand search has more than 5 help centers or categories collapse the list
    const multibrandFilterLists = document.querySelectorAll(
      ".multibrand-filter-list"
    );
    multibrandFilterLists.forEach((filter) => {
      if (filter.children.length > 6) {
        // Display the show more button
        const trigger = filter.querySelector(".see-all-filters");
        trigger.setAttribute("aria-hidden", false);

        // Add event handler for click
        trigger.addEventListener("click", (event) => {
          event.stopPropagation();
          trigger.parentNode.removeChild(trigger);
          filter.classList.remove("multibrand-filter-list--collapsed");
        });
      }
    });
  });

  const isPrintableChar = (str) => {
    return str.length === 1 && str.match(/^\S$/);
  };

  function Dropdown(toggle, menu) {
    this.toggle = toggle;
    this.menu = menu;

    this.menuPlacement = {
      top: menu.classList.contains("dropdown-menu-top"),
      end: menu.classList.contains("dropdown-menu-end"),
    };

    this.toggle.addEventListener("click", this.clickHandler.bind(this));
    this.toggle.addEventListener("keydown", this.toggleKeyHandler.bind(this));
    this.menu.addEventListener("keydown", this.menuKeyHandler.bind(this));
    document.body.addEventListener("click", this.outsideClickHandler.bind(this));

    const toggleId = this.toggle.getAttribute("id") || crypto.randomUUID();
    const menuId = this.menu.getAttribute("id") || crypto.randomUUID();

    this.toggle.setAttribute("id", toggleId);
    this.menu.setAttribute("id", menuId);

    this.toggle.setAttribute("aria-controls", menuId);
    this.menu.setAttribute("aria-labelledby", toggleId);

    if (!this.toggle.hasAttribute("aria-haspopup")) {
      this.toggle.setAttribute("aria-haspopup", "true");
    }

    if (!this.toggle.hasAttribute("aria-expanded")) {
      this.toggle.setAttribute("aria-expanded", "false");
    }

    this.toggleIcon = this.toggle.querySelector(".dropdown-chevron-icon");
    if (this.toggleIcon) {
      this.toggleIcon.setAttribute("aria-hidden", "true");
    }

    this.menu.setAttribute("tabindex", -1);
    this.menuItems.forEach((menuItem) => {
      menuItem.tabIndex = -1;
    });

    this.focusedIndex = -1;
  }

  Dropdown.prototype = {
    get isExpanded() {
      return this.toggle.getAttribute("aria-expanded") === "true";
    },

    get menuItems() {
      return Array.prototype.slice.call(
        this.menu.querySelectorAll("[role='menuitem'], [role='menuitemradio']")
      );
    },

    dismiss: function () {
      if (!this.isExpanded) return;

      this.toggle.setAttribute("aria-expanded", "false");
      this.menu.classList.remove("dropdown-menu-end", "dropdown-menu-top");
      this.focusedIndex = -1;
    },

    open: function () {
      if (this.isExpanded) return;

      this.toggle.setAttribute("aria-expanded", "true");
      this.handleOverflow();
    },

    handleOverflow: function () {
      var rect = this.menu.getBoundingClientRect();

      var overflow = {
        right: rect.left < 0 || rect.left + rect.width > window.innerWidth,
        bottom: rect.top < 0 || rect.top + rect.height > window.innerHeight,
      };

      if (overflow.right || this.menuPlacement.end) {
        this.menu.classList.add("dropdown-menu-end");
      }

      if (overflow.bottom || this.menuPlacement.top) {
        this.menu.classList.add("dropdown-menu-top");
      }

      if (this.menu.getBoundingClientRect().top < 0) {
        this.menu.classList.remove("dropdown-menu-top");
      }
    },

    focusByIndex: function (index) {
      if (!this.menuItems.length) return;

      this.menuItems.forEach((item, itemIndex) => {
        if (itemIndex === index) {
          item.tabIndex = 0;
          item.focus();
        } else {
          item.tabIndex = -1;
        }
      });

      this.focusedIndex = index;
    },

    focusFirstMenuItem: function () {
      this.focusByIndex(0);
    },

    focusLastMenuItem: function () {
      this.focusByIndex(this.menuItems.length - 1);
    },

    focusNextMenuItem: function (currentItem) {
      if (!this.menuItems.length) return;

      const currentIndex = this.menuItems.indexOf(currentItem);
      const nextIndex = (currentIndex + 1) % this.menuItems.length;

      this.focusByIndex(nextIndex);
    },

    focusPreviousMenuItem: function (currentItem) {
      if (!this.menuItems.length) return;

      const currentIndex = this.menuItems.indexOf(currentItem);
      const previousIndex =
        currentIndex <= 0 ? this.menuItems.length - 1 : currentIndex - 1;

      this.focusByIndex(previousIndex);
    },

    focusByChar: function (currentItem, char) {
      char = char.toLowerCase();

      const itemChars = this.menuItems.map((menuItem) =>
        menuItem.textContent.trim()[0].toLowerCase()
      );

      const startIndex =
        (this.menuItems.indexOf(currentItem) + 1) % this.menuItems.length;

      // look up starting from current index
      let index = itemChars.indexOf(char, startIndex);

      // if not found, start from start
      if (index === -1) {
        index = itemChars.indexOf(char, 0);
      }

      if (index > -1) {
        this.focusByIndex(index);
      }
    },

    outsideClickHandler: function (e) {
      if (
        this.isExpanded &&
        !this.toggle.contains(e.target) &&
        !e.composedPath().includes(this.menu)
      ) {
        this.dismiss();
        this.toggle.focus();
      }
    },

    clickHandler: function (event) {
      event.stopPropagation();
      event.preventDefault();

      if (this.isExpanded) {
        this.dismiss();
        this.toggle.focus();
      } else {
        this.open();
        this.focusFirstMenuItem();
      }
    },

    toggleKeyHandler: function (e) {
      const key = e.key;

      switch (key) {
        case "Enter":
        case " ":
        case "ArrowDown":
        case "Down": {
          e.stopPropagation();
          e.preventDefault();

          this.open();
          this.focusFirstMenuItem();
          break;
        }
        case "ArrowUp":
        case "Up": {
          e.stopPropagation();
          e.preventDefault();

          this.open();
          this.focusLastMenuItem();
          break;
        }
        case "Esc":
        case "Escape": {
          e.stopPropagation();
          e.preventDefault();

          this.dismiss();
          this.toggle.focus();
          break;
        }
      }
    },

    menuKeyHandler: function (e) {
      const key = e.key;
      const currentElement = this.menuItems[this.focusedIndex];

      if (e.ctrlKey || e.altKey || e.metaKey) {
        return;
      }

      switch (key) {
        case "Esc":
        case "Escape": {
          e.stopPropagation();
          e.preventDefault();

          this.dismiss();
          this.toggle.focus();
          break;
        }
        case "ArrowDown":
        case "Down": {
          e.stopPropagation();
          e.preventDefault();

          this.focusNextMenuItem(currentElement);
          break;
        }
        case "ArrowUp":
        case "Up": {
          e.stopPropagation();
          e.preventDefault();
          this.focusPreviousMenuItem(currentElement);
          break;
        }
        case "Home":
        case "PageUp": {
          e.stopPropagation();
          e.preventDefault();
          this.focusFirstMenuItem();
          break;
        }
        case "End":
        case "PageDown": {
          e.stopPropagation();
          e.preventDefault();
          this.focusLastMenuItem();
          break;
        }
        case "Tab": {
          if (e.shiftKey) {
            e.stopPropagation();
            e.preventDefault();
            this.dismiss();
            this.toggle.focus();
          } else {
            this.dismiss();
          }
          break;
        }
        default: {
          if (isPrintableChar(key)) {
            e.stopPropagation();
            e.preventDefault();
            this.focusByChar(currentElement, key);
          }
        }
      }
    },
  };

  // Drodowns

  window.addEventListener("DOMContentLoaded", () => {
    const dropdowns = [];
    const dropdownToggles = document.querySelectorAll(".dropdown-toggle");

    dropdownToggles.forEach((toggle) => {
      const menu = toggle.nextElementSibling;
      if (menu && menu.classList.contains("dropdown-menu")) {
        dropdowns.push(new Dropdown(toggle, menu));
      }
    });
  });

  // Share

  window.addEventListener("DOMContentLoaded", () => {
    const links = document.querySelectorAll(".share a");
    links.forEach((anchor) => {
      anchor.addEventListener("click", (event) => {
        event.preventDefault();
        window.open(anchor.href, "", "height = 500, width = 500");
      });
    });
  });

  // Vanilla JS debounce function, by Josh W. Comeau:
  // https://www.joshwcomeau.com/snippets/javascript/debounce/
  function debounce(callback, wait) {
    let timeoutId = null;
    return (...args) => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        callback.apply(null, args);
      }, wait);
    };
  }

  // Define variables for search field
  let searchFormFilledClassName = "search-has-value";
  let searchFormSelector = "form[role='search']";

  // Clear the search input, and then return focus to it
  function clearSearchInput(event) {
    event.target
      .closest(searchFormSelector)
      .classList.remove(searchFormFilledClassName);

    let input;
    if (event.target.tagName === "INPUT") {
      input = event.target;
    } else if (event.target.tagName === "BUTTON") {
      input = event.target.previousElementSibling;
    } else {
      input = event.target.closest("button").previousElementSibling;
    }
    input.value = "";
    input.focus();
  }

  // Have the search input and clear button respond
  // when someone presses the escape key, per:
  // https://twitter.com/adambsilver/status/1152452833234554880
  function clearSearchInputOnKeypress(event) {
    const searchInputDeleteKeys = ["Delete", "Escape"];
    if (searchInputDeleteKeys.includes(event.key)) {
      clearSearchInput(event);
    }
  }

  // Create an HTML button that all users -- especially keyboard users --
  // can interact with, to clear the search input.
  // To learn more about this, see:
  // https://adrianroselli.com/2019/07/ignore-typesearch.html#Delete
  // https://www.scottohara.me/blog/2022/02/19/custom-clear-buttons.html
  function buildClearSearchButton(inputId) {
    const button = document.createElement("button");
    button.setAttribute("type", "button");
    button.setAttribute("aria-controls", inputId);
    button.classList.add("clear-button");
    const buttonLabel = window.searchClearButtonLabelLocalized;
    const icon = `<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' focusable='false' role='img' viewBox='0 0 12 12' aria-label='${buttonLabel}'><path stroke='currentColor' stroke-linecap='round' stroke-width='2' d='M3 9l6-6m0 6L3 3'/></svg>`;
    button.innerHTML = icon;
    button.addEventListener("click", clearSearchInput);
    button.addEventListener("keyup", clearSearchInputOnKeypress);
    return button;
  }

  // Append the clear button to the search form
  function appendClearSearchButton(input, form) {
    const searchClearButton = buildClearSearchButton(input.id);
    form.append(searchClearButton);
    if (input.value.length > 0) {
      form.classList.add(searchFormFilledClassName);
    }
  }

  // Add a class to the search form when the input has a value;
  // Remove that class from the search form when the input doesn't have a value.
  // Do this on a delay, rather than on every keystroke.
  const toggleClearSearchButtonAvailability = debounce((event) => {
    const form = event.target.closest(searchFormSelector);
    form.classList.toggle(
      searchFormFilledClassName,
      event.target.value.length > 0
    );
  }, 200);

  // Search

  window.addEventListener("DOMContentLoaded", () => {
    // Set up clear functionality for the search field
    const searchForms = [...document.querySelectorAll(searchFormSelector)];
    const searchInputs = searchForms.map((form) =>
      form.querySelector("input[type='search']")
    );
    searchInputs.forEach((input) => {
      appendClearSearchButton(input, input.closest(searchFormSelector));
      input.addEventListener("keyup", clearSearchInputOnKeypress);
      input.addEventListener("keyup", toggleClearSearchButtonAvailability);
    });
  });

  const key = "returnFocusTo";

  function saveFocus() {
    const activeElementId = document.activeElement.getAttribute("id");
    sessionStorage.setItem(key, "#" + activeElementId);
  }

  function returnFocus() {
    const returnFocusTo = sessionStorage.getItem(key);
    if (returnFocusTo) {
      sessionStorage.removeItem("returnFocusTo");
      const returnFocusToEl = document.querySelector(returnFocusTo);
      returnFocusToEl && returnFocusToEl.focus && returnFocusToEl.focus();
    }
  }

  // Forms

  window.addEventListener("DOMContentLoaded", () => {
    // In some cases we should preserve focus after page reload
    returnFocus();

    // show form controls when the textarea receives focus or back button is used and value exists
    const commentContainerTextarea = document.querySelector(
      ".comment-container textarea"
    );
    const commentContainerFormControls = document.querySelector(
      ".comment-form-controls, .comment-ccs"
    );

    if (commentContainerTextarea) {
      commentContainerTextarea.addEventListener(
        "focus",
        function focusCommentContainerTextarea() {
          commentContainerFormControls.style.display = "block";
          commentContainerTextarea.removeEventListener(
            "focus",
            focusCommentContainerTextarea
          );
        }
      );

      if (commentContainerTextarea.value !== "") {
        commentContainerFormControls.style.display = "block";
      }
    }

    // Expand Request comment form when Add to conversation is clicked
    const showRequestCommentContainerTrigger = document.querySelector(
      ".request-container .comment-container .comment-show-container"
    );
    const requestCommentFields = document.querySelectorAll(
      ".request-container .comment-container .comment-fields"
    );
    const requestCommentSubmit = document.querySelector(
      ".request-container .comment-container .request-submit-comment"
    );

    if (showRequestCommentContainerTrigger) {
      showRequestCommentContainerTrigger.addEventListener("click", () => {
        showRequestCommentContainerTrigger.style.display = "none";
        Array.prototype.forEach.call(requestCommentFields, (element) => {
          element.style.display = "block";
        });
        requestCommentSubmit.style.display = "inline-block";

        if (commentContainerTextarea) {
          commentContainerTextarea.focus();
        }
      });
    }

    // Mark as solved button
    const requestMarkAsSolvedButton = document.querySelector(
      ".request-container .mark-as-solved:not([data-disabled])"
    );
    const requestMarkAsSolvedCheckbox = document.querySelector(
      ".request-container .comment-container input[type=checkbox]"
    );
    const requestCommentSubmitButton = document.querySelector(
      ".request-container .comment-container input[type=submit]"
    );

    if (requestMarkAsSolvedButton) {
      requestMarkAsSolvedButton.addEventListener("click", () => {
        requestMarkAsSolvedCheckbox.setAttribute("checked", true);
        requestCommentSubmitButton.disabled = true;
        requestMarkAsSolvedButton.setAttribute("data-disabled", true);
        requestMarkAsSolvedButton.form.submit();
      });
    }

    // Change Mark as solved text according to whether comment is filled
    const requestCommentTextarea = document.querySelector(
      ".request-container .comment-container textarea"
    );

    const usesWysiwyg =
      requestCommentTextarea &&
      requestCommentTextarea.dataset.helper === "wysiwyg";

    function isEmptyPlaintext(s) {
      return s.trim() === "";
    }

    function isEmptyHtml(xml) {
      const doc = new DOMParser().parseFromString(`<_>${xml}</_>`, "text/xml");
      const img = doc.querySelector("img");
      return img === null && isEmptyPlaintext(doc.children[0].textContent);
    }

    const isEmpty = usesWysiwyg ? isEmptyHtml : isEmptyPlaintext;

    if (requestCommentTextarea) {
      requestCommentTextarea.addEventListener("input", () => {
        if (isEmpty(requestCommentTextarea.value)) {
          if (requestMarkAsSolvedButton) {
            requestMarkAsSolvedButton.innerText =
              requestMarkAsSolvedButton.getAttribute("data-solve-translation");
          }
        } else {
          if (requestMarkAsSolvedButton) {
            requestMarkAsSolvedButton.innerText =
              requestMarkAsSolvedButton.getAttribute(
                "data-solve-and-submit-translation"
              );
          }
        }
      });
    }

    const selects = document.querySelectorAll(
      "#request-status-select, #request-organization-select"
    );

    selects.forEach((element) => {
      element.addEventListener("change", (event) => {
        event.stopPropagation();
        saveFocus();
        element.form.submit();
      });
    });

    // Submit requests filter form on search in the request list page
    const quickSearch = document.querySelector("#quick-search");
    if (quickSearch) {
      quickSearch.addEventListener("keyup", (event) => {
        if (event.keyCode === ENTER) {
          event.stopPropagation();
          saveFocus();
          quickSearch.form.submit();
        }
      });
    }

    // Submit organization form in the request page
    const requestOrganisationSelect = document.querySelector(
      "#request-organization select"
    );

    if (requestOrganisationSelect) {
      requestOrganisationSelect.addEventListener("change", () => {
        requestOrganisationSelect.form.submit();
      });

      requestOrganisationSelect.addEventListener("click", (e) => {
        // Prevents Ticket details collapsible-sidebar to close on mobile
        e.stopPropagation();
      });
    }

    // If there are any error notifications below an input field, focus that field
    const notificationElm = document.querySelector(".notification-error");
    if (
      notificationElm &&
      notificationElm.previousElementSibling &&
      typeof notificationElm.previousElementSibling.focus === "function"
    ) {
      notificationElm.previousElementSibling.focus();
    }
  });

})();

//image zoom


(function () {
  const selector = '.article-body img, article img';
  const overlay = document.createElement('div');
  overlay.className = 'kb-zoom-overlay';
  overlay.innerHTML = `
    <button class="kb-zoom-close" aria-label="Close">✕</button>
    <img class="kb-zoom-img" alt="">
  `;
  document.body.appendChild(overlay);

  const zoomImg = overlay.querySelector('.kb-zoom-img');
  const btnClose = overlay.querySelector('.kb-zoom-close');

  let scale = 1, tx = 0, ty = 0;
  let startX = 0, startY = 0, startTx = 0, startTy = 0;
  let dragging = false;

  function applyTransform() {
    zoomImg.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  }

  function fitImage() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const iw = zoomImg.naturalWidth, ih = zoomImg.naturalHeight;
    scale = Math.min(vw / iw, vh / ih) * 0.95; // fit-to-viewport with small margin
    tx = 0; ty = 0;
    applyTransform();
  }

  document.addEventListener('click', e => {
    const img = e.target.closest(selector);
    if (!img) return;
    e.preventDefault();
    zoomImg.src = img.currentSrc || img.src;
    if (zoomImg.complete && zoomImg.naturalWidth) {
      fitImage();
    } else {
      zoomImg.onload = fitImage;
    }
    overlay.classList.add('active');
    document.body.classList.add('kb-zoom-open');
  });

  function close() {
    overlay.classList.remove('active');
    document.body.classList.remove('kb-zoom-open');
    dragging = false;
  }

  btnClose.addEventListener('click', close);
  document.addEventListener('keydown', e => {
    if (!overlay.classList.contains('active')) return;
    if (e.key === 'Escape') close();
  });

  // ===== NEW: Close when clicking outside the image =====
  overlay.addEventListener('click', e => {
    // Only close if the click targets the overlay itself (background), not the image or the close button
    if (e.target === overlay) {
      close();
    }
  });

  // Prevent clicks on the image from bubbling and accidentally closing the overlay
  zoomImg.addEventListener('click', e => {
    e.stopPropagation();
  });
  // ===== END NEW =====

  // Zoom with wheel
  overlay.addEventListener('wheel', e => {
    if (!overlay.classList.contains('active')) return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.1 : -0.1;
    scale = Math.max(0.1, scale + step);
    applyTransform();
  }, { passive: false });

  // Drag to pan
  zoomImg.addEventListener('mousedown', e => {
    dragging = true;
    startX = e.clientX; startY = e.clientY;
    startTx = tx; startTy = ty;
    zoomImg.style.cursor = 'grabbing';
    e.preventDefault();
  });

  document.addEventListener('mousemove', e => {
    if (!dragging) return;
    tx = startTx + (e.clientX - startX);
    ty = startTy + (e.clientY - startY);
    applyTransform();
  });

  document.addEventListener('mouseup', () => {
    dragging = false;
    zoomImg.style.cursor = 'grab';
  });
})();

/* ===== KB Accordion (vanilla JS, ARIA, keyboard support) ===== */
(function () {
  // Enhance all accordions on the page
  var accordions = Array.prototype.slice.call(document.querySelectorAll('.kb-accordion'));
  if (!accordions.length) return;

  accordions.forEach(initAccordion);

  function initAccordion(root) {
    var mode = (root.getAttribute('data-mode') || 'single').toLowerCase(); // 'single'|'multiple'
    var nodes = Array.prototype.slice.call(root.children);

    // Collect pairs of <heading><panel>
    // We accept H2–H6 just in case; recommended is H3.
    var items = [];
    for (var i = 0; i < nodes.length - 1; i++) {
      var h = nodes[i];
      var p = nodes[i + 1];
      if (isHeading(h) && p && p.tagName === 'DIV') {
        items.push({ heading: h, panel: p });
        i++; // skip next; it's the panel we just consumed
      }
    }

    // Replace markup with accessible structure
    var frag = document.createDocumentFragment();
    items.forEach(function (pair, index) {
      var item = document.createElement('div');
      item.className = 'kb-acc-item';

      var header = document.createElement('div');
      header.className = 'kb-acc-header';

      var btn = document.createElement('button');
      btn.className = 'kb-acc-trigger';
      btn.type = 'button';

      // id wiring
      var btnId = uniqueId(root, 'kb-acc-btn-' + index);
      var panelId = uniqueId(root, 'kb-acc-panel-' + index);
      btn.id = btnId;

      // Move heading text into button
      btn.innerHTML = '<span class="kb-acc-title-text"></span>' +
        '<svg class="kb-acc-icon" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M5 3l6 5-6 5z"/></svg>';
      btn.querySelector('.kb-acc-title-text').innerHTML = pair.heading.innerHTML;

      // ARIA
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', panelId);

      header.appendChild(btn);

      // Panel structure
      var panel = document.createElement('div');
      panel.className = 'kb-acc-panel';
      panel.id = panelId;
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-labelledby', btnId);

      var inner = document.createElement('div');
      inner.className = 'kb-acc-panel-inner';
      // Move original content
      while (pair.panel.firstChild) inner.appendChild(pair.panel.firstChild);
      panel.appendChild(inner);

      item.appendChild(header);
      item.appendChild(panel);
      frag.appendChild(item);

      // Initial open state if author marked heading with data-open
      if (pair.heading.hasAttribute('data-open')) {
        openItem(root, btn, panel, mode, false);
      }

      // Remove original nodes
      pair.heading.remove();
      pair.panel.remove();

      // Events
      btn.addEventListener('click', function () {
        toggleItem(root, btn, panel, mode, true);
      });

      btn.addEventListener('keydown', function (e) {
        // Space/Enter toggles
        if (e.key === ' ' || e.key === 'Spacebar' || e.key === 'Enter') {
          e.preventDefault();
          toggleItem(root, btn, panel, mode, true);
        }
        // Arrow navigation between triggers
        else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault(); focusNextTrigger(root, btn);
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault(); focusPrevTrigger(root, btn);
        } else if (e.key === 'Home') {
          e.preventDefault(); focusFirstTrigger(root);
        } else if (e.key === 'End') {
          e.preventDefault(); focusLastTrigger(root);
        }
      });
    });

    root.appendChild(frag);
  }

  // Helpers
  function isHeading(el) {
    if (!el || !el.tagName) return false;
    var t = el.tagName.toUpperCase();
    return t === 'H2' || t === 'H3' || t === 'H4' || t === 'H5' || t === 'H6';
  }

  function uniqueId(scope, base) {
    var id = base;
    var i = 1;
    while (scope.querySelector('#' + CSS.escape(id))) {
      id = base + '-' + i++;
    }
    return id;
  }

  function panelMaxHeight(panel) {
    // Measure inner content height for smooth animation
    var inner = panel.querySelector('.kb-acc-panel-inner');
    if (!inner) return 0;
    // Temporarily ensure visibility for accurate height
    var prev = panel.style.maxHeight;
    panel.style.maxHeight = 'none';
    var h = inner.getBoundingClientRect().height;
    panel.style.maxHeight = prev || '';
    return Math.ceil(h);
  }

  function openItem(root, btn, panel, mode, animate) {
    if (mode !== 'multiple') {
      // Close others
      var openBtns = root.querySelectorAll('.kb-acc-trigger[aria-expanded="true"]');
      Array.prototype.forEach.call(openBtns, function (b) {
        if (b !== btn) {
          var p = b.parentElement.nextElementSibling;
          closeItem(b, p, animate);
        }
      });
    }
    btn.setAttribute('aria-expanded', 'true');
    var h = panelMaxHeight(panel);
    panel.style.maxHeight = (animate === false) ? 'none' : h + 'px';
    // After transition, set to 'none' to accommodate dynamic content growth
    if (animate !== false) {
      panel.addEventListener('transitionend', function te(ev) {
        if (ev.propertyName === 'max-height' && btn.getAttribute('aria-expanded') === 'true') {
          panel.style.maxHeight = 'none';
          panel.removeEventListener('transitionend', te);
        }
      });
    }
  }

  function closeItem(btn, panel, animate) {
    btn.setAttribute('aria-expanded', 'false');
    if (animate === false) {
      panel.style.maxHeight = '0';
      return;
    }
    // If currently 'none', set to exact px so transition back to 0 works
    if (panel.style.maxHeight === 'none' || !panel.style.maxHeight) {
      panel.style.maxHeight = panelMaxHeight(panel) + 'px';
      // force reflow
      panel.getBoundingClientRect();
    }
    panel.style.maxHeight = '0';
  }

  function toggleItem(root, btn, panel, mode, animate) {
    var expanded = btn.getAttribute('aria-expanded') === 'true';
    if (expanded) closeItem(btn, panel, animate);
    else openItem(root, btn, panel, mode, animate);
  }

  // Keyboard focus helpers
  function triggers(root) {
    return Array.prototype.slice.call(root.querySelectorAll('.kb-acc-trigger'));
  }
  function focusNextTrigger(root, btn) {
    var list = triggers(root); var i = list.indexOf(btn);
    if (i === -1) return; var next = list[(i + 1) % list.length]; next.focus();
  }
  function focusPrevTrigger(root, btn) {
    var list = triggers(root); var i = list.indexOf(btn);
    if (i === -1) return; var prev = list[(i - 1 + list.length) % list.length]; prev.focus();
  }
  function focusFirstTrigger(root) {
    var list = triggers(root); if (list[0]) list[0].focus();
  }
  function focusLastTrigger(root) {
    var list = triggers(root); if (list.length) list[list.length - 1].focus();
  }
})();
