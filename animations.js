/**
 * ============================================================
 *  Tsung-Hao Tseng — Resume Animations
 *  Powered by anime.js v4 (progressive enhancement)
 *  ---------------------------------------------------------
 *  Features:
 *    - Scroll progress bar (animated with anime.js)
 *    - Hero timeline entrance
 *    - Scroll-triggered section reveals with text animations
 *    - Word-by-word paragraph reveals
 *    - Animated heading underlines that grow on scroll
 *    - Staggered list items, skill tags, social links
 *    - Parallax-style scroll effects on images
 *    - Floating CTA pulse
 *    - Hover micro-interactions
 *    - Active nav link highlighting
 *    - Smooth scroll with anime.js
 * ============================================================
 */

document.addEventListener('DOMContentLoaded', () => {

  // Guard: if anime.js didn't load, bail out gracefully
  if (typeof anime === 'undefined' || !anime.animate) {
    console.warn('[animations.js] anime.js not available — skipping animations.');
    return;
  }

  const { animate, stagger, createTimeline } = anime;


  // ═══════════════════════════════════════════════
  // HELPERS
  // ═══════════════════════════════════════════════

  /** Set opacity:0 + translateY on elements (progressive enhancement) */
  function hideForAnimation(selector) {
    const els = document.querySelectorAll(selector);
    els.forEach(el => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(30px)';
    });
    return els;
  }

  /** Inject an animated underline bar into all matching h2s */
  function injectUnderlineBars(selector) {
    document.querySelectorAll(selector).forEach(h2 => {
      if (!h2.querySelector('.h2-underline-bar')) {
        const bar = document.createElement('span');
        bar.className = 'h2-underline-bar';
        h2.appendChild(bar);
      }
    });
  }

  /** Split paragraph text into word spans for word-reveal animation */
  function splitTextIntoWords(el) {
    const text = el.textContent;
    const words = text.split(/(\s+)/);
    el.innerHTML = '';
    el.classList.add('word-reveal-container');
    words.forEach(word => {
      if (word.trim() === '') {
        el.appendChild(document.createTextNode(word));
      } else {
        const span = document.createElement('span');
        span.className = 'word-span';
        span.textContent = word;
        el.appendChild(span);
      }
    });
  }


  // ═══════════════════════════════════════════════
  // SETUP — Pre-hide & inject elements
  // ═══════════════════════════════════════════════

  // Pre-hide elements that will be animated on scroll
  hideForAnimation('.word-card');
  hideForAnimation('#links');
  hideForAnimation('.image-card');
  hideForAnimation('#experience > h2');

  // Hero — hide before timeline
  const heroTitle = document.querySelector('#hero_title');
  const heroImage = document.querySelector('#hero_image');
  if (heroTitle) heroTitle.style.opacity = '0';
  if (heroImage) heroImage.style.opacity = '0';

  // Inject animated underline bars
  injectUnderlineBars('.word-card h2');
  injectUnderlineBars('#experience > h2');

  // Split the About Me paragraph for word-reveal
  const aboutParagraph = document.querySelector('#about_me p');
  if (aboutParagraph) splitTextIntoWords(aboutParagraph);

  // Split the hero tagline (p) for word-reveal
  const heroTagline = document.querySelector('#hero_title p');
  if (heroTagline) splitTextIntoWords(heroTagline);

  // Split Career Objective h3 for word-reveal
  const careerH3 = document.querySelector('#career-objective h3');
  if (careerH3) splitTextIntoWords(careerH3);


  // ═══════════════════════════════════════════════
  // 1. SCROLL PROGRESS BAR
  // ═══════════════════════════════════════════════
  const progressFill = document.getElementById('scroll-progress-fill');
  const progressObj = { width: 0 };

  function updateProgressBar() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;

    // Use anime.js to smoothly animate the bar width
    animate(progressFill, {
      width: scrollPercent + '%',
      duration: 150,
      ease: 'outQuart',
    });
  }

  window.addEventListener('scroll', updateProgressBar, { passive: true });
  updateProgressBar(); // initialize


  // ═══════════════════════════════════════════════
  // 2. HERO ENTRANCE — Title + Image Timeline
  // ═══════════════════════════════════════════════
  const heroTL = createTimeline({
    defaults: {
      ease: 'outExpo',
      duration: 1200,
    },
  });

  // Hero image fade + scale
  heroTL.add('#hero_image', {
    opacity: [0, 1],
    scale: [0.85, 1],
    duration: 1000,
    ease: 'outBack',
  }, 0);

  // Hero title wrapper
  heroTL.add('#hero_title', {
    opacity: [0, 1],
    x: [60, 0],
    duration: 1100,
    ease: 'outExpo',
  }, 200);

  // Hero h1 — character-like slide
  heroTL.add('#hero_title h1', {
    opacity: [0, 1],
    y: [30, 0],
    skewY: [2, 0],
    duration: 900,
    ease: 'outQuart',
  }, 350);

  // Hero subtitle (h2) — slide up + fade
  heroTL.add('#hero_title h2', {
    opacity: [0, 1],
    y: [20, 0],
    duration: 800,
    ease: 'outQuart',
  }, 550);

  // Hero tagline — word-by-word reveal
  if (heroTagline) {
    const heroWords = heroTagline.querySelectorAll('.word-span');
    heroTL.add(heroWords, {
      opacity: [0, 1],
      y: [8, 0],
      delay: stagger(30),
      duration: 500,
      ease: 'outQuart',
    }, 750);
  }


  // ═══════════════════════════════════════════════
  // 3. NAV BAR — Stagger buttons + scroll shadow
  // ═══════════════════════════════════════════════
  animate('.nav_bar .btn', {
    opacity: [0, 1],
    y: [-15, 0],
    delay: stagger(80, { start: 1000 }),
    duration: 600,
    ease: 'outQuart',
  });

  const nav = document.querySelector('.nav_bar');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      nav.classList.add('scrolled');
    } else {
      nav.classList.remove('scrolled');
    }
  }, { passive: true });


  // ═══════════════════════════════════════════════
  // 4. SCROLL-TRIGGERED REVEALS — Word Cards
  //    + word-by-word paragraph animation
  //    + animated heading underlines
  //    + staggered list items
  // ═══════════════════════════════════════════════
  const revealElements = document.querySelectorAll('.word-card');

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const el = entry.target;

        // Card fade in
        animate(el, {
          opacity: [0, 1],
          y: [40, 0],
          duration: 900,
          ease: 'outQuart',
        });

        // Animate h2 slide in
        const h2 = el.querySelector('h2');
        if (h2) {
          animate(h2, {
            opacity: [0, 1],
            x: [-25, 0],
            duration: 700,
            ease: 'outQuart',
            delay: 150,
          });

          // Grow the underline bar
          const bar = h2.querySelector('.h2-underline-bar');
          if (bar) {
            setTimeout(() => bar.classList.add('revealed'), 400);
          }
        }

        // Word-by-word paragraph reveal
        const wordSpans = el.querySelectorAll('.word-span');
        if (wordSpans.length) {
          animate(wordSpans, {
            opacity: [0, 1],
            y: [8, 0],
            delay: stagger(20, { start: 350 }),
            duration: 400,
            ease: 'outQuart',
          });
        }

        // Stagger child list items (non-word-reveal)
        const items = el.querySelectorAll('li');
        if (items.length) {
          animate(items, {
            opacity: [0, 1],
            x: [20, 0],
            delay: stagger(60, { start: 300 }),
            duration: 600,
            ease: 'outQuart',
          });
        }

        // Animate h3, h4, p elements within the card
        const subHeadings = el.querySelectorAll('h3, h4');
        if (subHeadings.length) {
          animate(subHeadings, {
            opacity: [0, 1],
            x: [-15, 0],
            delay: stagger(80, { start: 200 }),
            duration: 600,
            ease: 'outQuart',
          });
        }

        // Animate inline paragraphs (non word-split ones)
        const ps = el.querySelectorAll('p:not(.word-reveal-container)');
        if (ps.length) {
          animate(ps, {
            opacity: [0, 1],
            y: [15, 0],
            delay: stagger(100, { start: 400 }),
            duration: 700,
            ease: 'outQuart',
          });
        }

        revealObserver.unobserve(el);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });

  revealElements.forEach((el) => revealObserver.observe(el));


  // ═══════════════════════════════════════════════
  // 5. SOCIAL LINKS — Staggered pop-in
  // ═══════════════════════════════════════════════
  const linksSection = document.querySelector('#links');
  const linksFigures = document.querySelectorAll('#links figure');

  if (linksSection) {
    const linksObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animate(linksSection, {
            opacity: [0, 1],
            y: [30, 0],
            duration: 700,
            ease: 'outQuart',
          });

          animate(linksFigures, {
            opacity: [0, 1],
            scale: [0.7, 1],
            delay: stagger(120, { start: 300 }),
            duration: 700,
            ease: 'outBack',
          });

          // Bounce social icons
          animate('#links figure img', {
            rotate: [{ from: -8, to: 8 }, { to: 0 }],
            delay: stagger(120, { start: 600 }),
            duration: 600,
            ease: 'outElastic(1, .6)',
          });

          linksObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });

    linksObserver.observe(linksSection);
  }


  // ═══════════════════════════════════════════════
  // 6. EXPERIENCE SECTION — Title + Cards
  //    Enhanced with text & image animations
  // ═══════════════════════════════════════════════
  const expTitle = document.querySelector('#experience > h2');
  const imageCards = document.querySelectorAll('.image-card');

  // Experience title reveal with underline
  if (expTitle) {
    const expTitleObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animate(expTitle, {
            opacity: [0, 1],
            y: [30, 0],
            duration: 800,
            ease: 'outQuart',
          });

          // Grow the underline bar
          const bar = expTitle.querySelector('.h2-underline-bar');
          if (bar) {
            setTimeout(() => bar.classList.add('revealed'), 500);
          }

          expTitleObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });
    expTitleObserver.observe(expTitle);
  }

  // Image card observer — enhanced with inner text animations
  const cardObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const card = entry.target;
        const desc = card.querySelector('.image-card-description');
        const imgSection = card.querySelector('.image-card-img');

        // Card wrapper — slide up
        animate(card, {
          opacity: [0, 1],
          y: [50, 0],
          duration: 900,
          ease: 'outQuart',
        });

        // Description text animations
        if (desc) {
          // Title (h3) — slide in with slight skew
          const title = desc.querySelector('h3');
          if (title) {
            animate(title, {
              opacity: [0, 1],
              x: [-30, 0],
              skewX: [-2, 0],
              duration: 700,
              delay: 200,
              ease: 'outQuart',
            });
          }

          // Dates (h4) — slide in
          const dates = desc.querySelectorAll('h4');
          animate(dates, {
            opacity: [0, 1],
            x: [-20, 0],
            delay: stagger(80, { start: 300 }),
            duration: 600,
            ease: 'outQuart',
          });

          // Section headings (h5 — "Key Achievements", "Highlights")
          const h5s = desc.querySelectorAll('h5');
          animate(h5s, {
            opacity: [0, 1],
            y: [10, 0],
            delay: stagger(150, { start: 450 }),
            duration: 500,
            ease: 'outQuart',
          });

          // Stagger inner list items — cascading from left
          const listItems = desc.querySelectorAll('li');
          animate(listItems, {
            opacity: [0, 1],
            x: [-15, 0],
            delay: stagger(40, { start: 500 }),
            duration: 500,
            ease: 'outQuart',
          });
        }

        // Image — scale up from slightly smaller + slide from right
        if (imgSection) {
          const img = imgSection.querySelector('img');
          const caption = imgSection.querySelector('figcaption');

          if (img) {
            animate(img, {
              opacity: [0, 1],
              x: [40, 0],
              scale: [0.92, 1],
              duration: 1000,
              delay: 350,
              ease: 'outQuart',
            });
          }

          // Caption fades in below the image
          if (caption) {
            animate(caption, {
              opacity: [0, 1],
              y: [10, 0],
              duration: 600,
              delay: 700,
              ease: 'outQuart',
            });
          }
        }

        cardObserver.unobserve(card);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

  imageCards.forEach((card) => cardObserver.observe(card));


  // ═══════════════════════════════════════════════
  // 7. SKILL TAGS — Stagger pop-in
  // ═══════════════════════════════════════════════
  const techSkills = document.querySelector('#technical-skills');

  if (techSkills) {
    const skillObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          // Section sub-headings (h3)
          const subH3s = techSkills.querySelectorAll('h3');
          animate(subH3s, {
            opacity: [0, 1],
            x: [-20, 0],
            delay: stagger(120, { start: 300 }),
            duration: 600,
            ease: 'outQuart',
          });

          // Skill tags
          const tags = techSkills.querySelectorAll('.multi-line-li ul li');
          animate(tags, {
            opacity: [0, 1],
            scale: [0.8, 1],
            y: [10, 0],
            delay: stagger(30, { start: 500 }),
            duration: 500,
            ease: 'outBack',
          });

          skillObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    skillObserver.observe(techSkills);
  }


  // ═══════════════════════════════════════════════
  // 8. FLOATING CTA — Entrance + pulse
  // ═══════════════════════════════════════════════
  const ctaImg = document.querySelector('.cta-btn img');
  if (ctaImg) {
    animate(ctaImg, {
      opacity: [0, 1],
      scale: [0.5, 1],
      duration: 800,
      delay: 2000,
      ease: 'outBack',
    });

    animate(ctaImg, {
      scale: [1, 1.08],
      duration: 1800,
      delay: 3000,
      loop: true,
      alternate: true,
      ease: 'inOutSine',
    });
  }


  // ═══════════════════════════════════════════════
  // 9. NAV BUTTON — Hover micro-interaction
  // ═══════════════════════════════════════════════
  document.querySelectorAll('.nav_bar .btn').forEach((btn) => {
    btn.addEventListener('mouseenter', () => {
      animate(btn, {
        scale: [1, 1.06],
        duration: 300,
        ease: 'outBack',
      });
    });

    btn.addEventListener('mouseleave', () => {
      animate(btn, {
        scale: [1.06, 1],
        duration: 400,
        ease: 'outQuart',
      });
    });
  });


  // ═══════════════════════════════════════════════
  // 10. FOOTER — Entrance animation
  // ═══════════════════════════════════════════════
  const footer = document.querySelector('footer');

  if (footer) {
    const footerObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animate(footer, {
            opacity: [0, 1],
            y: [30, 0],
            duration: 800,
            ease: 'outQuart',
          });

          animate('footer p', {
            opacity: [0, 1],
            y: [15, 0],
            duration: 600,
            delay: 200,
            ease: 'outQuart',
          });

          animate('footer .btn', {
            opacity: [0, 1],
            scale: [0.9, 1],
            duration: 600,
            delay: 400,
            ease: 'outBack',
          });

          footerObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });

    footerObserver.observe(footer);
  }


  // ═══════════════════════════════════════════════
  // 11. PARALLAX-STYLE SCROLL EFFECTS ON IMAGES
  // ═══════════════════════════════════════════════
  const parallaxImages = document.querySelectorAll('.image-card img, #hero_image img');
  let ticking = false;

  function updateParallax() {
    const scrollY = window.scrollY;

    parallaxImages.forEach((img) => {
      const rect = img.getBoundingClientRect();
      const windowH = window.innerHeight;

      // Only process if the image is somewhat near the viewport
      if (rect.top < windowH + 100 && rect.bottom > -100) {
        // Calculate offset: how far through the viewport the element is
        const progress = (windowH - rect.top) / (windowH + rect.height);
        // Subtle Y shift based on scroll position (parallax)
        const yOffset = (progress - 0.5) * 20; // -10 to +10px range

        img.style.transform = `translateY(${yOffset}px) scale(1)`;
      }
    });

    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(updateParallax);
      ticking = true;
    }
  }, { passive: true });


  // ═══════════════════════════════════════════════
  // 12. IMAGE HOVER — Enhanced float effect
  // ═══════════════════════════════════════════════
  document.querySelectorAll('.image-card img').forEach((img) => {
    img.addEventListener('mouseenter', () => {
      animate(img, {
        scale: 1.04,
        rotate: 0.5,
        duration: 600,
        ease: 'outQuart',
      });
    });

    img.addEventListener('mouseleave', () => {
      animate(img, {
        scale: 1,
        rotate: 0,
        duration: 800,
        ease: 'outQuart',
      });
    });
  });

  // Hero image hover
  const heroImgEl = document.querySelector('#hero_image img');
  if (heroImgEl) {
    heroImgEl.addEventListener('mouseenter', () => {
      animate(heroImgEl, {
        scale: 1.06,
        rotate: -2,
        duration: 700,
        ease: 'outBack',
      });
    });

    heroImgEl.addEventListener('mouseleave', () => {
      animate(heroImgEl, {
        scale: 1,
        rotate: 0,
        duration: 900,
        ease: 'outQuart',
      });
    });
  }


  // ═══════════════════════════════════════════════
  // 13. ACTIVE NAV LINK — Highlight on scroll
  // ═══════════════════════════════════════════════
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav_bar .btn');

  const activateLink = () => {
    const scrollY = window.scrollY + 120;

    sections.forEach((section) => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute('id');

      if (scrollY >= top && scrollY < top + height) {
        navLinks.forEach((link) => {
          const isActive = link.getAttribute('href') === '#' + id;
          if (isActive) {
            link.style.background = '#555';
            link.style.color = '#fff';
          } else {
            link.style.background = '#2d2d2d';
            link.style.color = '#f5f5f5';
          }
        });
      }
    });
  };

  window.addEventListener('scroll', activateLink, { passive: true });


  // ═══════════════════════════════════════════════
  // 14. SOCIAL LINK HOVER — Bounce effect
  // ═══════════════════════════════════════════════
  document.querySelectorAll('#links figure').forEach((fig) => {
    fig.addEventListener('mouseenter', () => {
      const icon = fig.querySelector('img');
      animate(icon, {
        scale: [1, 1.2],
        rotate: [0, -12, 0],
        duration: 500,
        ease: 'outElastic(1, .5)',
      });
    });

    fig.addEventListener('mouseleave', () => {
      const icon = fig.querySelector('img');
      animate(icon, {
        scale: 1,
        rotate: 0,
        duration: 400,
        ease: 'outQuart',
      });
    });
  });


  // ═══════════════════════════════════════════════
  // 15. HERO IMAGE — Continuous subtle breathing
  // ═══════════════════════════════════════════════
  if (heroImgEl) {
    animate(heroImgEl, {
      boxShadow: [
        '0 16px 48px rgba(0,0,0,0.12)',
        '0 20px 60px rgba(0,0,0,0.18)',
      ],
      duration: 3000,
      delay: 2000,
      loop: true,
      alternate: true,
      ease: 'inOutSine',
    });
  }


  // ═══════════════════════════════════════════════
  // 16. WORD-CARD H2 — Letter-spacing on hover
  // ═══════════════════════════════════════════════
  document.querySelectorAll('.word-card h2, #experience > h2').forEach((h2) => {
    h2.addEventListener('mouseenter', () => {
      animate(h2, {
        letterSpacing: ['0em', '0.03em'],
        duration: 400,
        ease: 'outQuart',
      });

      // Expand underline bar on hover
      const bar = h2.querySelector('.h2-underline-bar');
      if (bar && bar.classList.contains('revealed')) {
        animate(bar, {
          width: '90px',
          duration: 400,
          ease: 'outQuart',
        });
      }
    });

    h2.addEventListener('mouseleave', () => {
      animate(h2, {
        letterSpacing: ['0.03em', '0em'],
        duration: 500,
        ease: 'outQuart',
      });

      const bar = h2.querySelector('.h2-underline-bar');
      if (bar && bar.classList.contains('revealed')) {
        animate(bar, {
          width: '60px',
          duration: 500,
          ease: 'outQuart',
        });
      }
    });
  });


  // ═══════════════════════════════════════════════
  // 17. SMOOTH SCROLL — Animated with anime.js
  // ═══════════════════════════════════════════════
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.querySelector(anchor.getAttribute('href'));
      if (target) {
        const targetY = target.getBoundingClientRect().top + window.scrollY - 80;
        const scrollObj = { y: window.scrollY };

        animate(scrollObj, {
          y: targetY,
          duration: 900,
          ease: 'inOutQuart',
          onUpdate: () => {
            window.scrollTo(0, scrollObj.y);
          },
        });
      }
    });
  });


  // ═══════════════════════════════════════════════
  // 18. CONTACT EMAIL HOVER
  // ═══════════════════════════════════════════════
  const emailLink = document.querySelector('#email a');
  if (emailLink) {
    emailLink.addEventListener('mouseenter', () => {
      animate(emailLink, {
        scale: [1, 1.03],
        color: ['#3a3a3a', '#111'],
        duration: 350,
        ease: 'outQuart',
      });
    });

    emailLink.addEventListener('mouseleave', () => {
      animate(emailLink, {
        scale: [1.03, 1],
        color: ['#111', '#3a3a3a'],
        duration: 400,
        ease: 'outQuart',
      });
    });
  }


  // ═══════════════════════════════════════════════
  // 19. EXPERIENCE CARD FIGCAPTIONS — typewriter feel
  // ═══════════════════════════════════════════════
  document.querySelectorAll('.image-card figcaption').forEach((caption) => {
    caption.style.opacity = '0';
  });


  // ═══════════════════════════════════════════════
  // 20. STRENGTHS SECTION — Arrow icon animation
  // ═══════════════════════════════════════════════
  const strengthsSection = document.querySelector('#strengths');
  if (strengthsSection) {
    const strengthsObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const items = strengthsSection.querySelectorAll('li');
          animate(items, {
            opacity: [0, 1],
            x: [30, 0],
            delay: stagger(100, { start: 400 }),
            duration: 700,
            ease: 'outBack',
          });

          strengthsObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });

    strengthsObserver.observe(strengthsSection);
  }


  // ═══════════════════════════════════════════════
  // 21. CAREER OBJECTIVE — Word reveal + list stagger
  // ═══════════════════════════════════════════════
  const careerSection = document.querySelector('#career-objective');
  if (careerSection) {
    const careerObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          // Word-by-word reveal for the h3
          const wordSpans = careerSection.querySelectorAll('.word-span');
          if (wordSpans.length) {
            animate(wordSpans, {
              opacity: [0, 1],
              y: [8, 0],
              delay: stagger(25, { start: 350 }),
              duration: 400,
              ease: 'outQuart',
            });
          }

          // List items stagger with bounce
          const items = careerSection.querySelectorAll('li');
          animate(items, {
            opacity: [0, 1],
            x: [25, 0],
            delay: stagger(100, { start: 600 }),
            duration: 600,
            ease: 'outBack',
          });

          careerObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });

    careerObserver.observe(careerSection);
  }


  console.log('[animations.js] ✓ All 21 anime.js animations initialized.');
});
