let slideIndex = 1;

let slideTimer;

document.addEventListener("DOMContentLoaded", () => {
  const prevButton = document.querySelector(".prev");
  const nextButton = document.querySelector(".next");
  const dotButtons = document.querySelectorAll(".dot");
  const navToggle = document.querySelector(".nav-toggle");
  const mainNav = document.querySelector(".main-nav");

  setActiveNav();
  initReveal();
  initContactForm();
  initCheckout();
  initReceipt();

  if (navToggle && mainNav) {
    const setNavState = (isOpen) => {
      mainNav.classList.toggle("is-open", isOpen);
      navToggle.classList.toggle("is-open", isOpen);
      navToggle.setAttribute("aria-expanded", String(isOpen));
    };

    navToggle.addEventListener("click", () => {
      const isOpen = !navToggle.classList.contains("is-open");
      setNavState(isOpen);
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setNavState(false));
    });

    document.addEventListener("click", (event) => {
      const target = event.target;
      if (
        !mainNav.contains(target) &&
        !navToggle.contains(target) &&
        mainNav.classList.contains("is-open")
      ) {
        setNavState(false);
      }
    });
  }

  if (prevButton && nextButton) {
    prevButton.addEventListener("click", () => {
      changeSlide(-1);
      resetAutoSlide();
    });

    nextButton.addEventListener("click", () => {
      changeSlide(1);
      resetAutoSlide();
    });
  }

  if (dotButtons.length > 0) {
    dotButtons.forEach((dot) => {
      dot.addEventListener("click", () => {
        const slideNumber = Number(dot.dataset.slide);
        currentSlide(slideNumber);
        resetAutoSlide();
      });
    });
  }

  setupPaymentRedirects();
  initShopFilters();
  initHeaderScroll();

  if (document.getElementsByClassName("slide").length > 0) {
    showSlides(slideIndex);
    startAutoSlide();

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopAutoSlide();
      } else {
        startAutoSlide();
      }
    });
  }
});

function setActiveNav() {
  const currentPage = window.location.pathname.split("/").pop() || "Home.html";
  const navLinks = document.querySelectorAll(".main-nav a");

  navLinks.forEach((link) => {
    const linkHref = link.getAttribute("href");
    if (!linkHref) return;

    if (linkHref === currentPage) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });
}

function initReveal() {
  const revealItems = document.querySelectorAll(
    ".section, .feature-grid article, .product-card, .payment-card, .contact-card, .image-card, .hero-banner",
  );

  if (!revealItems.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 },
  );

  revealItems.forEach((item) => {
    item.classList.add("reveal");
    observer.observe(item);
  });
}

function initContactForm() {
  const form = document.querySelector(".contact-form");
  if (!form) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const endpoint = form.getAttribute("action") || "";
    const nameField = form.querySelector('[name="name"]');
    const message = document.createElement("p");
    message.className = "form-message";
    message.setAttribute("role", "status");
    message.setAttribute("aria-live", "polite");

    if (endpoint.includes("your-form-id")) {
      message.textContent =
        "Contact delivery is not configured yet. Please add a real Formspree endpoint or backend before publishing.";
    } else {
      const name = nameField ? nameField.value.trim() : "";
      message.textContent = `Thanks${name ? ", " + name : ""}. Your message is ready to be sent.`;
      form.submit();
      return;
    }

    const existingMessage = form.querySelector(".form-message");
    if (existingMessage) existingMessage.remove();
    form.appendChild(message);
  });
}

function setupPaymentRedirects() {
  const paymentButtons = document.querySelectorAll(".payment-button");

  paymentButtons.forEach((button) => {
    const redirectUrl = button.dataset.url;
    if (!redirectUrl) return;

    button.addEventListener("click", () => {
      if (button.classList.contains("buy-now-button")) {
        const card = button.closest(".product-card");
        if (card) {
          const product = {
            name: card.querySelector("h3")?.textContent.trim() || "Alien Wear item",
            category:
              card.querySelector(".product-category")?.textContent.trim() ||
              "Fashion",
            price: card.querySelector(".price")?.textContent.trim() || "D 0",
            image: card.querySelector("img")?.getAttribute("src") || "",
            size: "M",
            quantity: 1,
          };
          sessionStorage.setItem("alienWearOrder", JSON.stringify(product));
        }
      }
      window.location.href = redirectUrl;
    });
  });
}

function initCheckout() {
  const form = document.querySelector(".checkout-form");
  if (!form) return;

  const storedOrder = JSON.parse(
    sessionStorage.getItem("alienWearOrder") || "null",
  );
  const sizeSummary = document.querySelector("#checkout-size");

  if (storedOrder) {
    const name = document.querySelector(
      ".checkout-product-summary h2",
    );
    const image = document.querySelector(".checkout-product-image");
    const total = document.querySelector(".checkout-product-summary .total-row strong");

    if (name) name.textContent = storedOrder.name;
    if (image) {
      image.src = storedOrder.image;
      image.alt = storedOrder.name;
    }
    if (total) total.textContent = storedOrder.price;
    const storedSize = document.querySelector('[name="size"]');
    if (storedSize && storedOrder.size) {
      storedSize.value = storedOrder.size;
      if (sizeSummary) sizeSummary.textContent = storedOrder.size;
    }
  }

  form.querySelectorAll("input:not([type='radio']), textarea, select").forEach((field) => {
    field.required = true;
  });

  const sizeField = form.querySelector('[name="size"]');
  if (sizeField && sizeSummary) {
    sizeSummary.textContent = sizeField.value;
    sizeField.addEventListener("change", () => {
      sizeSummary.textContent = sizeField.value;
    });
  }

  const quantityField = form.querySelector('[name="quantity"]');
  const quantitySummary = document.querySelector("#checkout-quantity");
  if (quantityField && quantitySummary) {
    quantitySummary.textContent = quantityField.value;
    quantityField.addEventListener("input", () => {
      quantitySummary.textContent = quantityField.value || "1";
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const selectedPayment =
      form.querySelector('input[name="payment"]:checked')?.nextElementSibling
        ?.textContent.trim() || "Wave";
    const size = form.querySelector('[name="size"]')?.value || "M";
    const quantity = Number(form.querySelector('[name="quantity"]')?.value || 1);
    const order = {
      ...(storedOrder || {
        name: "Alien Wear item",
        price: "D 0",
        image: "",
      }),
      size,
      quantity,
      payment: selectedPayment,
      firstName: form.querySelector('[name="firstName"]')?.value.trim(),
      lastName: form.querySelector('[name="lastName"]')?.value.trim(),
      email: form.querySelector('[name="email"]')?.value.trim(),
      phone: form.querySelector('[name="phone"]')?.value.trim(),
      address: form.querySelector('[name="address"]')?.value.trim(),
      status: "Awaiting payment confirmation",
      orderNumber: `AW-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${String(Date.now()).slice(-4)}`,
    };

    sessionStorage.setItem("alienWearOrder", JSON.stringify(order));
    window.location.href = "receipt.html";
  });
}

function initReceipt() {
  const receipt = document.querySelector(".confirmation-card");
  if (!receipt) return;

  const order = JSON.parse(
    sessionStorage.getItem("alienWearOrder") || "null",
  );
  if (!order) return;

  const replacements = [
    [".receipt-row:nth-child(1) strong", order.orderNumber],
    [".receipt-row:nth-child(2) strong", new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })],
    [".receipt-row:nth-child(3) strong", order.status],
    [".receipt-row:nth-child(4) strong", order.payment],
    [".confirmation-product-summary h2", order.name],
    ["#receipt-size", order.size],
    ["#receipt-quantity", String(order.quantity || 1)],
  ];

  replacements.forEach(([selector, value]) => {
    const element = document.querySelector(selector);
    if (element && value) element.textContent = value;
  });

  const image = document.querySelector(".confirmation-product-panel img");
  if (image && order.image) {
    image.src = order.image;
    image.alt = order.name;
  }

  const subtotal = document.querySelector(".receipt-total .summary-row:nth-child(1) strong");
  const delivery = document.querySelector(".receipt-total .summary-row:nth-child(2) strong");
  const total = document.querySelector(".receipt-total .summary-row:nth-child(3) strong");
  const productPrice = document.querySelector(
    ".confirmation-product-summary .total-row strong",
  );

  if (subtotal) subtotal.textContent = order.price;
  if (delivery) delivery.textContent = "D 0";
  if (total) total.textContent = order.price;
  if (productPrice) productPrice.textContent = order.price;

  const printButton = document.querySelector(".print-receipt-button");
  if (printButton) {
    printButton.addEventListener("click", () => window.print());
  }
}

function initShopFilters() {
  const filterButtons = document.querySelectorAll(".filter-button");
  const productCards = document.querySelectorAll(
    ".modest-product-grid .product-card",
  );
  const collectionCount = document.querySelector(".collection-count");
  if (!filterButtons.length || !productCards.length) return;

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;

      filterButtons.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");

      let visibleCount = 0;
      productCards.forEach((card) => {
        card.hidden =
          filter !== "all" && card.dataset.category !== filter;
        if (!card.hidden) visibleCount += 1;
      });
      if (collectionCount) {
        collectionCount.textContent =
          `${visibleCount} curated ${visibleCount === 1 ? "piece" : "pieces"}`;
      }
    });
  });
}

function initHeaderScroll() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  let lastScrollY = window.pageYOffset;
  let ticking = false;

  window.addEventListener(
    "scroll",
    () => {
      const currentScrollY = window.pageYOffset;

      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (currentScrollY > lastScrollY + 10) {
            header.classList.add("site-header--hidden");
            header.classList.remove("site-header--visible");
            header.classList.add("site-header--scrolled");
          } else if (currentScrollY < lastScrollY - 10) {
            header.classList.remove("site-header--hidden");
            header.classList.add("site-header--visible");
            header.classList.add("site-header--scrolled");
          }

          if (currentScrollY <= 20) {
            header.classList.remove("site-header--scrolled");
          }

          lastScrollY = currentScrollY;
          ticking = false;
        });
      }

      ticking = true;
    },
    { passive: true },
  );
}

function startAutoSlide() {
  stopAutoSlide();
  slideTimer = setInterval(() => {
    changeSlide(1);
  }, 5000);
}

function stopAutoSlide() {
  if (slideTimer) {
    clearInterval(slideTimer);
  }
}

function resetAutoSlide() {
  stopAutoSlide();
  startAutoSlide();
}

function changeSlide(n) {
  showSlides((slideIndex += n));
}

function currentSlide(n) {
  showSlides((slideIndex = n));
}

function showSlides(n) {
  const slides = document.getElementsByClassName("slide");
  const dots = document.getElementsByClassName("dot");

  if (slides.length === 0) {
    return;
  }

  if (n > slides.length) {
    slideIndex = 1;
  }
  if (n < 1) {
    slideIndex = slides.length;
  }

  for (let i = 0; i < slides.length; i++) {
    slides[i].classList.remove("is-active", "is-prev");
  }

  for (let i = 0; i < dots.length; i++) {
    dots[i].className = dots[i].className.replace(" active", "");
  }

  const activeSlide = slides[slideIndex - 1];
  activeSlide.classList.add("is-active");

  for (let i = 0; i < slides.length; i++) {
    if (i !== slideIndex - 1) {
      slides[i].classList.add("is-prev");
    }
  }

  dots[slideIndex - 1].className += " active";
}
