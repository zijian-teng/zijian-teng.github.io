document.addEventListener('DOMContentLoaded', function () {
  let lastMeasuredMenusWidth = 0

  const adjustMenu = (change = false) => {
    const $nav = document.getElementById('nav')
    if (!$nav) return
    if (window.innerWidth <= 768) {
      $nav.classList.add('hide-menu')
      return
    }

    const $blogName = document.getElementById('site-name')
    const $menusEle = document.querySelector('#menus .menus_items')
    const $navRight = document.getElementById('nav-right')

    // Temporarily reveal menus if hidden so we can measure real width after portrait->landscape rotation
    const wasHidden = $nav.classList.contains('hide-menu')
    if (wasHidden && (change || !lastMeasuredMenusWidth)) {
      $nav.classList.remove('hide-menu')
    }

    const blogNameWidth = ($blogName && $blogName.offsetWidth) || 0
    const liveMenusWidth = ($menusEle && $menusEle.offsetWidth) || 0
    if (liveMenusWidth > 0) lastMeasuredMenusWidth = liveMenusWidth
    const menusWidth = liveMenusWidth || lastMeasuredMenusWidth
    const rightWidth = ($navRight && $navRight.offsetWidth) || 0

    const shouldHide = blogNameWidth + menusWidth + rightWidth > $nav.offsetWidth - 48
    if (shouldHide) {
      $nav.classList.add('hide-menu')
    } else {
      $nav.classList.remove('hide-menu')
    }
  }

  // 初始化header
  const initAdjust = () => {
    adjustMenu()
    const $nav = document.getElementById('nav')
    if ($nav) $nav.classList.add('show')
  }

  // sidebar menus — Native smooth open/close (zero JS touch hijacking)
  const sidebarFn = () => {
    const $toggleMenu = document.getElementById('toggle-menu')
    const $mobileSidebarMenus = document.getElementById('sidebar-menus')
    const $menuMask = document.getElementById('menu-mask')
    const $body = document.body
    if (!$toggleMenu || !$mobileSidebarMenus || !$menuMask) return

    const toggleLink = $toggleMenu.querySelector('a')
    if (toggleLink) {
      toggleLink.setAttribute('aria-label', '打开导航菜单')
      toggleLink.setAttribute('aria-expanded', 'false')
      toggleLink.setAttribute('aria-controls', 'sidebar-menus')
    }
    $mobileSidebarMenus.setAttribute('role', 'dialog')
    $mobileSidebarMenus.setAttribute('aria-modal', 'true')
    $mobileSidebarMenus.setAttribute('aria-label', '站点导航菜单')

    // Inject accessible top close header for clear wayfinding
    if (!$mobileSidebarMenus.querySelector('.drawer-header')) {
      const header = document.createElement('div')
      header.className = 'drawer-header'
      header.innerHTML =
        '<span class="drawer-title">导航菜单</span>' +
        '<button type="button" class="drawer-close-btn" aria-label="关闭导航菜单"><i class="fas fa-xmark" aria-hidden="true"></i></button>'
      $mobileSidebarMenus.insertBefore(header, $mobileSidebarMenus.firstChild)
      header.querySelector('.drawer-close-btn').addEventListener('click', () => closeMobileSidebar())
    }

    function openMobileSidebar () {
      acy.sidebarPaddingR()
      $body.style.overflow = 'hidden'
      acy.fadeIn($menuMask, 0.3)
      $mobileSidebarMenus.classList.add('open')
      if (toggleLink) toggleLink.setAttribute('aria-expanded', 'true')
    }

    function closeMobileSidebar (restoreFocus = true) {
      $body.style.overflow = ''
      $body.style.paddingRight = ''
      $mobileSidebarMenus.classList.remove('open')
      acy.fadeOut($menuMask, 0.25)
      if (toggleLink) {
        toggleLink.setAttribute('aria-expanded', 'false')
        if (restoreFocus) {
          requestAnimationFrame(() => { try { toggleLink.focus() } catch (e) {} })
        }
      }
    }

    $toggleMenu.addEventListener('click', (e) => {
      e.preventDefault()
      if ($mobileSidebarMenus.classList.contains('open')) closeMobileSidebar()
      else openMobileSidebar()
    })

    if (!window.__sidebarGlobalBound) {
      window.__sidebarGlobalBound = true
      $menuMask.addEventListener('click', () => {
        if ($mobileSidebarMenus.classList.contains('open')) {
          closeMobileSidebar()
        }
      })

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && $mobileSidebarMenus.classList.contains('open')) {
          e.preventDefault()
          closeMobileSidebar()
        }
      })

      window.addEventListener('resize', () => {
        const tm = document.getElementById('toggle-menu')
        if (tm && acy.isHidden(tm)) {
          if ($mobileSidebarMenus.classList.contains('open')) closeMobileSidebar(false)
        }
      })
    }
  }

  // Global Accessibility Hydration (Apple HIG Lens 1: accessible names & clean keyboard tab order)
  const hydrateAccessibility = () => {
    const labelMap = [
      ['#toggle-menu a', '打开导航菜单'],
      ['#nav-right #search-button a', '站内搜索 (⌘K)'],
      ['#hide-aside-btn', '切换侧边栏显示'],
      ['#go-up', '回到顶部'],
      ['#console .close-btn', '关闭控制台'],
      ['#console .console-mask', '关闭控制台'],
      ['#toPageText', '输入目标页码'],
      ['#toPageButton', '跳转到指定页面'],
      ['#consoleHideAside .asideSwitch', '切换侧边栏显示'],
      ['#consoleMusic .music-switch', '切换背景音乐'],
      ['.post-copyright__author_img', '作者主页'],
      ['#footer-bar .footer-bar-link.cc', '知识共享署名协议 CC BY-NC-SA 4.0']
    ]
    labelMap.forEach(([sel, fallback]) => {
      document.querySelectorAll(sel).forEach((el) => {
        if (!el.getAttribute('aria-label')) {
          el.setAttribute('aria-label', el.getAttribute('title') || fallback)
        }
      })
    })
    // Ensure icon-only links with title also expose aria-label to screen readers
    document.querySelectorAll('a[title], button[title], [onclick][title]').forEach((el) => {
      const txt = (el.textContent || '').trim()
      if (!txt && !el.getAttribute('aria-label')) {
        el.setAttribute('aria-label', el.getAttribute('title'))
      }
    })
    // Hide purely decorative 3.5px category color strip links from redundant Tab focus
    document.querySelectorAll('#recent-posts > .recent-post-item .post_cover > a').forEach((a) => {
      a.setAttribute('aria-hidden', 'true')
      a.setAttribute('tabindex', '-1')
    })
    // Mark pure FontAwesome/heofont icons as aria-hidden when inside labeled controls
    document.querySelectorAll('a i.fas, a i.far, a i.fab, a i.heofont, button i.fas, button i.far, button i.fab').forEach((ic) => {
      if (!ic.getAttribute('aria-hidden')) ic.setAttribute('aria-hidden', 'true')
    })
  }
  hydrateAccessibility()
  window.addEventListener('pjax:complete', hydrateAccessibility)

  /**
 * 首頁top_img底下的箭頭
 */
  const scrollDownInIndex = () => {
    const $scrollDownEle = document.getElementById('scroll-down')
    $scrollDownEle && $scrollDownEle.addEventListener('click', function () {
      acy.scrollToDest(document.getElementById('content-inner').offsetTop, 300)
    })
  }

  /**
 * 代碼
 * 只適用於Hexo默認的代碼渲染
 */
  const addHighlightTool = function () {
    const highLight = GLOBAL_CONFIG.highlight
    if (!highLight) return

    const isHighlightCopy = highLight.highlightCopy
    const isHighlightLang = highLight.highlightLang
    const isHighlightShrink = GLOBAL_CONFIG_SITE.isHighlightShrink
    const highlightHeightLimit = highLight.highlightHeightLimit
    const isShowTool = isHighlightCopy || isHighlightLang || isHighlightShrink !== undefined
    const $figureHighlight = highLight.plugin === 'highlighjs' ? document.querySelectorAll('figure.highlight') : document.querySelectorAll('pre[class*="language-"]')

    if (!((isShowTool || highlightHeightLimit) && $figureHighlight.length)) return

    const isPrismjs = highLight.plugin === 'prismjs'

    const COPY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="3" ry="3"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>'
    const CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'

    let highlightShrinkEle = ''
    let highlightCopyEle = ''
    const highlightShrinkClass = isHighlightShrink === true ? 'closed' : ''

    highlightShrinkEle = `<div class="mac-dots"><span class="mac-dot mac-dot-red" aria-hidden="true"></span><button type="button" class="mac-dot mac-dot-yellow expand ${highlightShrinkClass}" title="折叠 / 展开代码" aria-label="折叠或展开代码"></button><span class="mac-dot mac-dot-green" aria-hidden="true"></span></div>`

    if (isHighlightCopy) {
      highlightCopyEle = `<div class="copy-notice"></div><button type="button" class="code-copy-btn" title="复制代码" aria-label="复制代码">${COPY_ICON}</button>`
    }

    const showCopiedFeedback = (btn) => {
      if (!btn) return
      const notice = btn.previousElementSibling
      btn.classList.add('copied')
      btn.innerHTML = CHECK_ICON
      if (notice && notice.classList.contains('copy-notice')) {
        notice.innerText = '已复制'
        notice.style.opacity = 1
      }
      clearTimeout(btn._copyTimer)
      btn._copyTimer = setTimeout(() => {
        btn.classList.remove('copied')
        btn.innerHTML = COPY_ICON
        if (notice && notice.classList.contains('copy-notice')) {
          notice.style.opacity = 0
        }
      }, 1300)
    }

    const copy = (text, btn) => {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => showCopiedFeedback(btn)).catch(() => {
          try { document.execCommand('copy') } catch (e) {}
          showCopiedFeedback(btn)
        })
      } else if (document.queryCommandSupported && document.queryCommandSupported('copy')) {
        try { document.execCommand('copy') } catch (e) {}
        showCopiedFeedback(btn)
      } else if (GLOBAL_CONFIG.Snackbar !== undefined) {
        acy.snackbarShow(GLOBAL_CONFIG.copy.noSupport)
      }
    }

    // click events
    const highlightCopyFn = (ele, btn) => {
      const $buttonParent = ele.parentNode
      $buttonParent.classList.add('copy-true')
      const codePre = isPrismjs ? $buttonParent.querySelector('pre code') : $buttonParent.querySelector('table .code pre')
      let text = ''
      if (codePre) {
        const selection = window.getSelection()
        const range = document.createRange()
        range.selectNodeContents(codePre)
        selection.removeAllRanges()
        selection.addRange(range)
        text = selection.toString()
        copy(text, btn || ele.querySelector('.code-copy-btn'))
        selection.removeAllRanges()
      }
      $buttonParent.classList.remove('copy-true')
    }

    const highlightShrinkFn = (ele) => {
      const $nextEle = [...ele.parentNode.children].slice(1)
      const expandBtn = ele.querySelector('.expand')
      const isNowClosed = !ele.classList.contains('closed')
      ele.classList.toggle('closed', isNowClosed)
      if (expandBtn) expandBtn.classList.toggle('closed', isNowClosed)
      $nextEle.forEach(e => { e.style.display = isNowClosed ? 'none' : '' })
    }

    const highlightToolsFn = function (e) {
      const expandBtn = e.target.closest('.expand')
      const copyBtn = e.target.closest('.code-copy-btn')
      if (expandBtn) highlightShrinkFn(this)
      else if (copyBtn) highlightCopyFn(this, copyBtn)
      else if (this.classList.contains('closed') && e.target.closest('.code-lang')) highlightShrinkFn(this)
    }

    const expandCode = function () {
      this.classList.toggle('expand-done')
    }

    function createEle (lang, item, service) {
      const fragment = document.createDocumentFragment()

      if (isShowTool) {
        const hlTools = document.createElement('div')
        hlTools.className = `highlight-tools ${highlightShrinkClass}`
        hlTools.innerHTML = highlightShrinkEle + lang + highlightCopyEle
        hlTools.addEventListener('click', highlightToolsFn)
        fragment.appendChild(hlTools)
      }

      if (item.offsetHeight > 300 + 30) {
      // if (item.offsetHeight) {
        const ele = document.createElement('div')
        ele.className = 'code-expand-btn'
        ele.innerHTML = '<i class="heofont icon-xiaxiangshuangjiantou"></i>'
        ele.addEventListener('click', expandCode)
        fragment.appendChild(ele)
      }

      if (service === 'hl') {
        item.insertBefore(fragment, item.firstChild)
      } else {
        item.parentNode.insertBefore(fragment, item)
      }
    }

    if (isHighlightLang) {
      if (isPrismjs) {
        $figureHighlight.forEach(function (item) {
          const langName = item.getAttribute('data-language') ? item.getAttribute('data-language') : 'Code'
          const highlightLangEle = `<div class="code-lang">${langName}</div>`
          acy.wrap(item, 'figure', '', 'highlight')
          createEle(highlightLangEle, item)
        })
      } else {
        $figureHighlight.forEach(function (item) {
          let langName = item.getAttribute('class').split(' ')[1]
          if (langName === 'plain' || langName === undefined) langName = 'Code'
          const highlightLangEle = `<div class="code-lang">${langName}</div>`
          createEle(highlightLangEle, item, 'hl')
        })
      }
    } else {
      if (isPrismjs) {
        $figureHighlight.forEach(function (item) {
          acy.wrap(item, 'figure', '', 'highlight')
          createEle('', item)
        })
      } else {
        $figureHighlight.forEach(function (item) {
          createEle('', item, 'hl')
        })
      }
    }
  }

  /**
 * PhotoFigcaption
 */
  function addPhotoFigcaption () {
    document.querySelectorAll('#article-container img').forEach(function (item) {
      if (item.closest('.justified-gallery, .z-gallery')) return
      const parentEle = item.parentNode
      const ele = document.createElement('div')
      ele.className = 'img-alt is-center'
      ele.textContent = item.getAttribute('alt')
      parentEle.insertBefore(ele, item.nextSibling)
    })
  }

  /**
   * Editorial CSS-Grid Gallery (.z-gallery) enhancement
   * Detects ultra-tall mobile screenshots so they display top-framed with a clean badge.
   */
  const enhanceZGalleries = function () {
    document.querySelectorAll('#article-container .z-gallery').forEach(gallery => {
      const items = gallery.querySelectorAll('.z-gallery-item')
      items.forEach(item => {
        const img = item.querySelector('img')
        const media = item.querySelector('.z-gallery-media')
        if (!img || !media) return

        const checkRatio = () => {
          if (!img.naturalWidth || !img.naturalHeight) return
          const ratio = img.naturalHeight / img.naturalWidth
          if (ratio >= 1.75) {
            item.classList.add('is-tall-screenshot')
            gallery.classList.add('has-tall-screenshot')
            if (!media.querySelector('.z-gallery-badge')) {
              const badge = document.createElement('span')
              badge.className = 'z-gallery-badge'
              badge.innerHTML = '<i class="fas fa-expand-alt"></i> 长图 · 点击看全图'
              media.appendChild(badge)
            }
          }
        }

        if (img.complete && img.naturalWidth > 0) {
          checkRatio()
        } else {
          img.addEventListener('load', checkRatio, { once: true })
        }
      })
    })
  }

  /**
 * justified-gallery 圖庫排版
 * 需要 jQuery
 */

  let detectJgJsLoad = false
  const runJustifiedGallery = function (ele) {
    const $justifiedGallery = $(ele)
    const $imgList = $justifiedGallery.find('img')
    $imgList.unwrap()
    if ($imgList.length) {
      $imgList.each(function (i, o) {
        if ($(o).attr('data-lazy-src')) $(o).attr('src', $(o).attr('data-lazy-src'))
        $(o).wrap('<div></div>')
      })
    }

    if (detectJgJsLoad) acy.initJustifiedGallery($justifiedGallery)
    else {
      $('head').append(`<link rel="stylesheet" type="text/css" href="${GLOBAL_CONFIG.source.justifiedGallery.css}">`)
      $.getScript(`${GLOBAL_CONFIG.source.justifiedGallery.js}`, function () {
        acy.initJustifiedGallery($justifiedGallery)
      })
      detectJgJsLoad = true
    }
  }

  /**
 * fancybox和 mediumZoom
 */
  const addFancybox = function (ele) {
    const runFancybox = (ele) => {
      ele.each(function (i, o) {
        const $this = $(o)
        const lazyloadSrc = $this.attr('data-lazy-src') || $this.attr('src')
        const lazyloadSrc1600 = lazyloadSrc + '_1600w'
        const dataCaption = $this.attr('alt') || ''
        if (lazyloadSrc.indexOf('!blogimg') != -1) {
          $this.wrap(`<a href="${lazyloadSrc}" data-fancybox="images" data-caption="${dataCaption}" class="fancybox" data-srcset="${lazyloadSrc1600} 1600w"></a>`)
        }else {
          $this.wrap(`<a href="${lazyloadSrc}" data-fancybox="images" data-caption="${dataCaption}" class="fancybox" data-srcset="${lazyloadSrc} 1600w"></a>`)
        }

      })

      $().fancybox({
        selector: '[data-fancybox]',
        loop: true,
        transitionEffect: 'slide',
        protect: true,
        buttons: ['slideShow', 'fullScreen', 'thumbs', 'close'],
        hash: false
      })
    }

    if (typeof $.fancybox === 'undefined') {
      $('head').append(`<link rel="stylesheet" type="text/css" href="${GLOBAL_CONFIG.source.fancybox.css}">`)
      $.getScript(`${GLOBAL_CONFIG.source.fancybox.js}`, function () {
        runFancybox($(ele))
      })
    } else {
      runFancybox($(ele))
    }
  }

  const addMediumZoom = () => {
    const zoom = mediumZoom(document.querySelectorAll('#article-container :not(a)>img'))
    zoom.on('open', e => {
      const photoBg = document.documentElement.getAttribute('data-theme') === 'dark' ? '#121212' : '#fff'
      zoom.update({
        background: photoBg
      })
    })
  }

  const jqLoadAndRun = () => {
    const $fancyboxEle = GLOBAL_CONFIG.lightbox === 'fancybox'
      ? document.querySelectorAll('#article-container :not(a):not(.gallery-group) > img, #article-container > img,.bber-content-img > img')
      : []
    const fbLengthNoZero = $fancyboxEle.length > 0
    const $jgEle = document.querySelectorAll('#article-container .justified-gallery')
    const jgLengthNoZero = $jgEle.length > 0

    if (jgLengthNoZero || fbLengthNoZero) {
      acy.isJqueryLoad(() => {
        jgLengthNoZero && runJustifiedGallery($jgEle)
        fbLengthNoZero && addFancybox($fancyboxEle)
      })
    }
  }

  /**
 * 滾動處理
 */
  const scrollFn = function () {
    const $rightside = document.getElementById('rightside')
    const innerHeight = window.innerHeight + 0

    const syncBackToTop = (top) => {
      if (!$rightside) return
      $rightside.style.cssText = ''
      $rightside.classList.toggle('show-totop', top > 240)
      const footerBar = document.getElementById('footer-bar') || document.getElementById('footer')
      let lift = 0
      if (footerBar) {
        const fr = footerBar.getBoundingClientRect()
        if (fr.top < window.innerHeight) {
          lift = Math.ceil(window.innerHeight - fr.top)
        }
      }
      $rightside.style.setProperty('--totop-lift', lift + 'px')
    }
    syncBackToTop(window.scrollY || document.documentElement.scrollTop || 0)

    // 當滾動條小于 0 的時候
    if (document.body.scrollHeight <= innerHeight) {
      syncBackToTop(0)
      return
    }

    let initTop = 0
    let isChatShow = true
    const $header = document.getElementById('page-header')
    const $gulitop = document.getElementById('guli_top')
    const $cookies_window = document.getElementById('cookies-window')
    const isChatBtnHide = typeof chatBtnHide === 'function'
    const isChatBtnShow = typeof chatBtnShow === 'function'
    if (window.__mainScrollFn) {
      window.removeEventListener('scroll', window.__mainScrollFn)
    }
    window.__mainScrollFn = acy.throttle(function (e) {
      const currentTop = window.scrollY || document.documentElement.scrollTop
      const isDown = scrollDirection(currentTop)
      syncBackToTop(currentTop)
      if (currentTop > 0) {
        if (isDown) {
          if ($header.classList.contains('nav-visible')) $header.classList.remove('nav-visible')
          if (isChatBtnShow && isChatShow === true) {
            chatBtnHide()
            isChatShow = false
          }
        } else {
          if (!$header.classList.contains('nav-visible')) $header.classList.add('nav-visible')
          if (isChatBtnHide && isChatShow === false) {
            chatBtnShow()
            isChatShow = true
          }
        }
        $header.classList.add('nav-fixed')
      } else {
        if (currentTop === 0) {
          $header.classList.remove('nav-fixed', 'nav-visible')
        }
      }
    }, 100)
    window.addEventListener('scroll', window.__mainScrollFn, { passive: true })

    // find the scroll direction
    function scrollDirection (currentTop) {
      const result = currentTop > initTop // true is down & false is up
      initTop = currentTop
      return result
    }
  }

  /**
 *  toc
 */
  const tocFn = function () {
    const $cardTocLayout = document.getElementById('card-toc')
    const $cardToc = $cardTocLayout.getElementsByClassName('toc-content')[0]
    const $tocLink = $cardToc.querySelectorAll('.toc-link')
    const $article = document.getElementById('article-container')

    // main of scroll
    window.tocScrollFn = acy.throttle(function () {
      const currentTop = window.scrollY || document.documentElement.scrollTop
      scrollPercent(currentTop)
      findHeadPosition(currentTop)
    }, 100)
    window.addEventListener('scroll', window.tocScrollFn, { passive: true })

    const scrollPercent = function (currentTop) {
      const docHeight = $article.clientHeight
      const winHeight = document.documentElement.clientHeight
      const headerHeight = $article.offsetTop
      const contentMath = (docHeight > winHeight) ? (docHeight - winHeight) : (document.documentElement.scrollHeight - winHeight)
      const scrollPercent = (currentTop - headerHeight) / (contentMath)
      const scrollPercentRounded = Math.round(scrollPercent * 100)
      const percentage = (scrollPercentRounded > 100) ? 100 : (scrollPercentRounded <= 0) ? 0 : scrollPercentRounded
      $cardToc.setAttribute('progress-percentage', percentage)
    }

    // anchor
    const isAnchor = GLOBAL_CONFIG.isanchor
    const updateAnchor = function (anchor) {
      if (window.history.replaceState && anchor !== window.location.hash) {
        if (!anchor) anchor = location.pathname
        const title = GLOBAL_CONFIG_SITE.title
        window.history.replaceState({
          url: location.href,
          title: title
        }, title, anchor)
      }
    }

    const mobileToc = {
      open: () => {
        $cardTocLayout.style.cssText = 'animation: toc-open .3s; opacity: 1; right: 45px'
      },

      close: () => {
        $cardTocLayout.style.animation = 'toc-close .2s'
        setTimeout(() => {
          $cardTocLayout.style.cssText = "opacity:''; animation: ''; right: ''"
        }, 100)
      }
    }

    const $mobileTocBtn = document.getElementById('mobile-toc-button')
    $mobileTocBtn && $mobileTocBtn.addEventListener('click', () => {
      if (window.getComputedStyle($cardTocLayout).getPropertyValue('opacity') === '0') mobileToc.open()
      else mobileToc.close()
    })

    // toc元素點擊
    $cardToc.addEventListener('click', (e) => {
      const $target = e.target.closest ? e.target.closest('.toc-link') : (e.target.classList.contains('toc-link') ? e.target : e.target.parentElement)
      const href = $target && $target.getAttribute('href')
      if (!href) return
      e.preventDefault()
      const headingEl = document.getElementById(decodeURI(href).replace('#', ''))
      if (headingEl) acy.scrollToDest(acy.getEleTop(headingEl), 300)
      if (window.innerWidth <= 900) {
        mobileToc.close()
      }
    })

    const autoScrollToc = function (item) {
      const activePosition = item.getBoundingClientRect().top
      const sidebarScrollTop = $cardToc.scrollTop
      if (activePosition > (document.documentElement.clientHeight - 100)) {
        $cardToc.scrollTop = sidebarScrollTop + 150
      }
      if (activePosition < 100) {
        $cardToc.scrollTop = sidebarScrollTop - 150
      }
    }

    // find head position & add active class
    const list = $article.querySelectorAll('h1,h2,h3,h4,h5,h6')
    let detectItem = ''
    const findHeadPosition = function (top) {
      if ($tocLink.length === 0 || top === 0) {
        return false
      }

      let currentId = ''
      let currentIndex = ''

      list.forEach(function (ele, index) {
        if (top > acy.getEleTop(ele) - 80) {
          currentId = '#' + encodeURI(ele.getAttribute('id'))
          currentIndex = index
        }
      })

      if (detectItem === currentIndex) return

      if (isAnchor) updateAnchor(currentId)

      if (currentId === '') {
        $cardToc.querySelectorAll('.active').forEach(i => { i.classList.remove('active') })
        detectItem = currentIndex
        return
      }

      detectItem = currentIndex

      $cardToc.querySelectorAll('.active').forEach(item => { item.classList.remove('active') })
      const currentActive = $tocLink[currentIndex]
      currentActive.classList.add('active')

      setTimeout(() => {
        autoScrollToc(currentActive)
      }, 0)

      let parent = currentActive.parentNode

      for (; !parent.matches('.toc'); parent = parent.parentNode) {
        if (parent.matches('li')) parent.classList.add('active')
      }
    }
  }

  /**
 * Rightside
 */
  const rightSideFn = {
    switchReadMode: () => { // read-mode
      const $body = document.body
      $body.classList.add('read-mode')
      const newEle = document.createElement('button')
      newEle.type = 'button'
      newEle.className = 'fas fa-sign-out-alt exit-readmode'
      $body.appendChild(newEle)

      function clickFn () {
        $body.classList.remove('read-mode')
        newEle.remove()
        newEle.removeEventListener('click', clickFn)
      }

      newEle.addEventListener('click', clickFn)
    },
    switchDarkMode: () => { // Switch Between Light And Dark Mode
      const nowMode = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
      if (nowMode === 'light') {
        activateDarkMode()
        saveToLocal.set('theme', 'dark', 2);
        GLOBAL_CONFIG.Snackbar !== undefined && acy.snackbarShow(GLOBAL_CONFIG.Snackbar.day_to_night,false,2000);
      } else {
        activateLightMode();
        saveToLocal.set('theme', 'light', 2);
        GLOBAL_CONFIG.Snackbar !== undefined && acy.snackbarShow(GLOBAL_CONFIG.Snackbar.night_to_day,false,2000);
      }
      // handle some cases
      typeof utterancesTheme === 'function' && utterancesTheme()
      typeof FB === 'object' && window.loadFBComment()
      window.DISQUS && document.getElementById('disqus_thread').children.length && setTimeout(() => window.disqusReset(), 200)
    },
    showOrHideBtn: () => { // rightside 點擊設置 按鈕 展開
      document.getElementById('rightside-config-hide').classList.toggle('show')
    },
    scrollToTop: () => { // Back to top
      acy.scrollToDest(0, 500)
    },
    hideAsideBtn: () => { // Hide aside
      const $htmlDom = document.documentElement.classList
      $htmlDom.contains('hide-aside')
        ? saveToLocal.set('aside-status', 'show', 2)
        : saveToLocal.set('aside-status', 'hide', 2)
      $htmlDom.toggle('hide-aside')
    },

    adjustFontSize: (plus) => {
      const fontSizeVal = parseInt(window.getComputedStyle(document.documentElement).getPropertyValue('--global-font-size'))
      let newValue = ''
      if (plus) {
        if (fontSizeVal >= 20) return
        newValue = fontSizeVal + 1
        document.documentElement.style.setProperty('--global-font-size', newValue + 'px')
        const $nav = document.getElementById('nav')
        $nav && !$nav.classList.contains('hide-menu') && adjustMenu(true)
      } else {
        if (fontSizeVal <= 10) return
        newValue = fontSizeVal - 1
        document.documentElement.style.setProperty('--global-font-size', newValue + 'px')
        const $nav = document.getElementById('nav')
        $nav && $nav.classList.contains('hide-menu') && adjustMenu(true)
      }

      saveToLocal.set('global-font-size', newValue, 2)
      // document.getElementById('font-text').innerText = newValue
    }
  }

  document.getElementById('rightside').addEventListener('click', function (e) {
    const $target = e.target.id || e.target.parentNode.id
    switch ($target) {
      case 'go-up':
        rightSideFn.scrollToTop()
        break
      case 'rightside_config':
        rightSideFn.showOrHideBtn()
        break
      case 'readmode':
        rightSideFn.switchReadMode()
        break
      case 'darkmode':
        rightSideFn.switchDarkMode()
        break
      case 'hide-aside-btn':
        rightSideFn.hideAsideBtn()
        break
      case 'font-plus':
        rightSideFn.adjustFontSize(true)
        break
      case 'font-minus':
        rightSideFn.adjustFontSize()
        break
      default:
        break
    }
  })

  /**
 * menu
 * 側邊欄sub-menu 展開/收縮 & 頂部導航欄觸控/點擊二級菜單（修復 iPhone 橫屏 / iPad 無法展開）
 */
  const closeAllNavDropdowns = (blurFocused = false) => {
    document.querySelectorAll('#nav .menus_items .menus_item.is-open').forEach((item) => {
      item.classList.remove('is-open')
      const trigger = item.querySelector(':scope > a.site-page')
      if (trigger) trigger.setAttribute('aria-expanded', 'false')
    })
    if (blurFocused && document.activeElement && document.activeElement.closest && document.activeElement.closest('#nav #menus')) {
      try { document.activeElement.blur() } catch (e) {}
    }
  }

  const syncNavDropdownAttrs = () => {
    document.querySelectorAll('#nav .menus_items .menus_item').forEach((item) => {
      const trigger = item.querySelector(':scope > a.site-page.group')
      const child = item.querySelector(':scope > .menus_item_child')
      if (trigger && child) {
        trigger.setAttribute('aria-haspopup', 'true')
        trigger.setAttribute('aria-expanded', item.classList.contains('is-open') ? 'true' : 'false')
        child.style.display = ''
      }
    })
  }

  const clickFnOfSubMenu = function () {
    document.querySelectorAll('#sidebar-menus .expand').forEach(function (e) {
      e.addEventListener('click', function () {
        this.classList.toggle('hide')
        const $dom = this.parentNode.nextElementSibling
        if (acy.isHidden($dom)) {
          $dom.style.display = 'block'
        } else {
          $dom.style.display = 'none'
        }
      })
    })

    if (window.__navDropdownBound) return
    window.__navDropdownBound = true

    let openScrollY = 0

    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('#nav #menus .menus_item > a.site-page.group')
      if (trigger) {
        const item = trigger.parentElement
        const child = item && item.querySelector(':scope > .menus_item_child')
        if (child) {
          e.preventDefault()
          e.stopPropagation()
          const willOpen = !item.classList.contains('is-open')
          closeAllNavDropdowns(false)
          if (willOpen) {
            child.style.display = ''
            item.classList.add('is-open')
            trigger.setAttribute('aria-expanded', 'true')
            openScrollY = window.scrollY || document.documentElement.scrollTop || 0
          } else {
            trigger.setAttribute('aria-expanded', 'false')
            try { trigger.blur() } catch (err) {}
          }
          return
        }
      }

      if (e.target.closest('#nav #menus .menus_item_child a')) {
        closeAllNavDropdowns(true)
        return
      }

      if (!e.target.closest('#nav #menus')) {
        closeAllNavDropdowns(true)
      }
    })

    document.addEventListener('pointerout', (e) => {
      if (e.pointerType !== 'mouse') return
      const item = e.target && e.target.closest && e.target.closest('#nav #menus .menus_item.is-open')
      if (!item) return
      if (!e.relatedTarget || !item.contains(e.relatedTarget)) {
        item.classList.remove('is-open')
        const trigger = item.querySelector(':scope > a.site-page')
        if (trigger) trigger.setAttribute('aria-expanded', 'false')
      }
    })

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllNavDropdowns(true)
      }
    })

    window.addEventListener('scroll', () => {
      if (!document.querySelector('#nav .menus_items .menus_item.is-open')) return
      const curY = window.scrollY || document.documentElement.scrollTop || 0
      if (Math.abs(curY - openScrollY) > 40) {
        closeAllNavDropdowns(true)
      }
    }, { passive: true })

    window.addEventListener('resize', () => closeAllNavDropdowns(false))
    window.addEventListener('orientationchange', () => closeAllNavDropdowns(true))
    document.addEventListener('pjax:send', () => closeAllNavDropdowns(true))
  }

  /**
 * 複製時加上版權信息
 */
  const addCopyright = () => {
    const copyright = GLOBAL_CONFIG.copyright
    document.body.oncopy = (e) => {
      e.preventDefault()
      let textFont; const copyFont = window.getSelection(0).toString()
      if (copyFont.length > copyright.limitCount) {
        textFont = copyFont + '\n' + '\n' + '\n' +
        copyright.languages.author + '\n' +
        copyright.languages.link + window.location.href + '\n' +
        copyright.languages.source + '\n' +
        copyright.languages.info
      } else {
        textFont = copyFont
      }
      if (e.clipboardData) {
        return e.clipboardData.setData('text', textFont)
      } else {
        return window.clipboardData.setData('text', textFont)
      }
    }
  }

  /**
 * 網頁運行時間
 */
  const addRuntime = () => {
    const $runtimeCount = document.getElementById('runtimeshow')
    if ($runtimeCount) {
      const publishDate = $runtimeCount.getAttribute('data-publishDate')
      $runtimeCount.innerText = acy.diffDate(publishDate) + ' ' + GLOBAL_CONFIG.runtime
    }
  }

  /**
 * 最後一次更新時間
 */
  const addLastPushDate = () => {
    const $lastPushDateItem = document.getElementById('last-push-date')
    if ($lastPushDateItem) {
      const lastPushDate = $lastPushDateItem.getAttribute('data-lastPushDate')
      $lastPushDateItem.innerText = acy.diffDate(lastPushDate, true)
    }
  }

  /**
 * table overflow & editorial table UX
 */
  const addTableWrap = function () {
    const $tables = document.querySelectorAll('#article-container :not(.highlight) > table, #article-container > table')
    if (!$tables.length) return

    $tables.forEach(table => {
      if (table.closest('.table-wrap')) return

      const wrap = document.createElement('div')
      wrap.className = 'table-wrap'
      const scroller = document.createElement('div')
      scroller.className = 'table-scroll'

      table.parentNode.insertBefore(wrap, table)
      wrap.appendChild(scroller)
      scroller.appendChild(table)

      const headerCells = Array.from(table.querySelectorAll('thead th'))
      const bodyRows = Array.from(table.querySelectorAll('tbody tr'))
      const colCount = headerCells.length

      if (colCount >= 7) {
        wrap.classList.add('is-wide-table')
      }

      // Summary row (合计 / 总计)
      const lastRow = bodyRows[bodyRows.length - 1]
      if (lastRow && lastRow.cells.length) {
        const firstText = (lastRow.cells[0].textContent || '').trim()
        if (/^(合计|总计|Total)$/i.test(firstText)) {
          lastRow.classList.add('is-summary-row')
        }
      }

      // Classify cells (numbers, negatives, dates) and section dividers
      bodyRows.forEach((row, rIdx) => {
        const isSummary = row.classList.contains('is-summary-row')
        if (!isSummary && rIdx > 0 && row.cells[0] && row.cells[0].textContent.trim() && colCount >= 7) {
          row.classList.add('is-group-start')
        }
        Array.from(row.cells).forEach(cell => {
          const txt = cell.textContent.trim()
          if (/^-?\d+(\.\d+)?$/.test(txt) || txt === '-' || txt === '—') {
            cell.classList.add('is-num')
            if (/^-\d+(\.\d+)?$/.test(txt)) cell.classList.add('is-neg')
          } else if (/^\d{4}-\d{2}(-\d{2})?$/.test(txt)) {
            cell.classList.add('is-date')
          }
        })
      })

      // Sticky key column & note column on wide tables
      if (colCount >= 7 && headerCells.length >= 2) {
        const h0 = headerCells[0].textContent.trim()
        const useSecondSticky = (h0 === '分类' || h0 === '类别')
        const stickyIdx = useSecondSticky ? 1 : 0

        if (useSecondSticky) {
          headerCells[0].classList.add('col-group')
          bodyRows.forEach(r => r.cells[0] && r.cells[0].classList.add('col-group'))
        }

        headerCells[stickyIdx].classList.add('col-sticky')
        bodyRows.forEach(r => r.cells[stickyIdx] && r.cells[stickyIdx].classList.add('col-sticky'))

        const lastHeader = headerCells[colCount - 1]
        if (lastHeader && /备注|说明|Note/i.test(lastHeader.textContent.trim())) {
          lastHeader.classList.add('col-note')
          bodyRows.forEach(r => r.cells[colCount - 1] && r.cells[colCount - 1].classList.add('col-note'))
        }
      }

      const hint = document.createElement('div')
      hint.className = 'table-scroll-hint'
      hint.innerHTML = '<span><i class="fas fa-arrows-alt-h"></i> 左右滑动查看完整数据</span>'
      wrap.appendChild(hint)

      const syncScrollState = () => {
        const maxScroll = scroller.scrollWidth - scroller.clientWidth
        const isOverflow = maxScroll > 4
        wrap.classList.toggle('is-scrollable', isOverflow)
        wrap.classList.toggle('is-scrolled-left', scroller.scrollLeft > 4)
        wrap.classList.toggle('is-scrolled-right', isOverflow && scroller.scrollLeft < maxScroll - 4)
      }

      scroller.addEventListener('scroll', syncScrollState, { passive: true })
      window.addEventListener('resize', syncScrollState, { passive: true })
      requestAnimationFrame(syncScrollState)
      setTimeout(syncScrollState, 180)
    })
  }

  /**
 * tag-hide
 */
  const clickFnOfTagHide = function () {
    const $hideInline = document.querySelectorAll('#article-container .hide-button')
    if ($hideInline.length) {
      $hideInline.forEach(function (item) {
        item.addEventListener('click', function (e) {
          const $this = this
          const $hideContent = $this.nextElementSibling
          $this.classList.toggle('open')
          if ($this.classList.contains('open')) {
            if ($hideContent.querySelectorAll('.justified-gallery').length > 0) {
              acy.initJustifiedGallery($hideContent.querySelectorAll('.justified-gallery'))
            }
          }
        })
      })
    }
  }

  const tabsFn = {
    clickFnOfTabs: function () {
      document.querySelectorAll('#article-container .tab > button').forEach(function (item) {
        item.addEventListener('click', function (e) {
          const $this = this
          const $tabItem = $this.parentNode

          if (!$tabItem.classList.contains('active')) {
            const $tabContent = $tabItem.parentNode.nextElementSibling
            const $siblings = acy.siblings($tabItem, '.active')[0]
            $siblings && $siblings.classList.remove('active')
            $tabItem.classList.add('active')
            const tabId = $this.getAttribute('data-href').replace('#', '')
            const childList = [...$tabContent.children]
            childList.forEach(item => {
              if (item.id === tabId) item.classList.add('active')
              else item.classList.remove('active')
            })
            const $isTabJustifiedGallery = $tabContent.querySelectorAll(`#${tabId} .justified-gallery`)
            if ($isTabJustifiedGallery.length > 0) {
              acy.initJustifiedGallery($isTabJustifiedGallery)
            }
          }
        })
      })
    },
    backToTop: () => {
      document.querySelectorAll('#article-container .tabs .tab-to-top').forEach(function (item) {
        item.addEventListener('click', function () {
          acy.scrollToDest(acy.getEleTop(acy.getParents(this, '.tabs')), 300)
        })
      })
    }
  }

  const toggleCardCategory = function () {
    // Handled cleanly by heo.initAsideCategories()
  }

  const switchComments = function () {
    let switchDone = false
    const $switchBtn = document.querySelector('#comment-switch > .switch-btn')
    $switchBtn && $switchBtn.addEventListener('click', function () {
      this.classList.toggle('move')
      document.querySelectorAll('#post-comment > .comment-wrap > div').forEach(function (item) {
        if (acy.isHidden(item)) {
          item.style.cssText = 'display: block;animation: tabshow .5s'
        } else {
          item.style.cssText = "display: none;animation: ''"
        }
      })

      if (!switchDone && typeof loadOtherComment === 'function') {
        switchDone = true
        loadOtherComment()
      }
    })
  }

  const addPostOutdateNotice = function () {
    const data = GLOBAL_CONFIG.noticeOutdate
    const diffDay = acy.diffDate(GLOBAL_CONFIG_SITE.postUpdate)
    if (diffDay >= data.limitDay) {
      const ele = document.createElement('div')
      ele.className = 'post-outdate-notice'
      ele.textContent = data.messagePrev + ' ' + diffDay + ' ' + data.messageNext
      const $targetEle = document.getElementById('article-container')
      if (data.position === 'top') {
        $targetEle.insertBefore(ele, $targetEle.firstChild)
      } else {
        $targetEle.appendChild(ele)
      }
    }
  }

  const lazyloadImg = () => {
    window.lazyLoadInstance = new LazyLoad({
      elements_selector: 'img',
      threshold: 0,
      data_src: 'lazy-src'
    })
  }

  const relativeDate = function (selector) {
    selector.forEach(item => {
      const $this = item
      const timeVal = $this.getAttribute('datetime')
      if (timeVal) {
        const d = new Date(timeVal)
        if (!isNaN(d.getTime())) {
          $this.innerText = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
        }
      }
      $this.style.display = 'inline'
    })
  }

  const unRefreshFn = function () {
    window.addEventListener('resize', () => adjustMenu(true))
    window.addEventListener('orientationchange', () => { setTimeout(() => adjustMenu(true), 120) })

    clickFnOfSubMenu()
    GLOBAL_CONFIG.islazyload && lazyloadImg()
    GLOBAL_CONFIG.copyright !== undefined && addCopyright()
  }

  window.refreshFn = function () {
    initAdjust()
    syncNavDropdownAttrs()

    if (GLOBAL_CONFIG_SITE.isPost) {
      GLOBAL_CONFIG_SITE.isToc && tocFn()
      GLOBAL_CONFIG.noticeOutdate !== undefined && addPostOutdateNotice()
      GLOBAL_CONFIG.relativeDate.post && relativeDate(document.querySelectorAll('#post-meta time'))
    } else {
      GLOBAL_CONFIG.relativeDate.homepage && relativeDate(document.querySelectorAll('#recent-posts time'))
      GLOBAL_CONFIG.runtime && addRuntime()
      addLastPushDate()
      toggleCardCategory()
    }

    sidebarFn()
    GLOBAL_CONFIG_SITE.isHome && scrollDownInIndex()
    addHighlightTool()
    GLOBAL_CONFIG.isPhotoFigcaption && addPhotoFigcaption()
    enhanceZGalleries()
    jqLoadAndRun()
    GLOBAL_CONFIG.lightbox === 'mediumZoom' && addMediumZoom()
    scrollFn()
    addTableWrap()
    clickFnOfTagHide()
    tabsFn.clickFnOfTabs()
    tabsFn.backToTop()
    switchComments()
  }

  refreshFn()
  unRefreshFn()
})
