let heo_cookiesTime = null
  , heo_musicPlaying = !1
  , heo_keyboard = !1
  , heo_intype = !1
  // , heogpt = null
  , lastSayHello = "";
var heo = {
    darkModeStatus: function() {
        "light" == ("dark" === document.documentElement.getAttribute("data-theme") ? "dark" : "light") ? $(".menu-darkmode-text").text("深色模式") : $(".menu-darkmode-text").text("浅色模式")
    },
    initIndexEssay: function() {
        if (document.querySelector("#bber-talk"))
            new Swiper(".swiper-container",{
                direction: "vertical",
                loop: !0,
                autoplay: {
                    delay: 3e3,
                    pauseOnMouseEnter: !0
                }
            })
    },
    onlyHome: function() {
        var e = window.location.pathname;
        "/" == (e = decodeURIComponent(e)) ? $(".only-home").attr("style", "display: flex") : $(".only-home").attr("style", "display: none")
    },
    is_Post: function() {
        return window.location.href.indexOf(GLOBAL_CONFIG.post_root) >= 0
    },
    addNavBackgroundInit: function() {
        var e = 0
          , t = 0;
        document.body && (e = document.body.scrollTop),
        document.documentElement && (t = document.documentElement.scrollTop),
        0 != (e - t > 0 ? e : t) && (document.getElementById("page-header").classList.add("nav-fixed"),
        document.getElementById("page-header").classList.add("nav-visible"),
        $("#cookies-window").hide())
    },
    tagPageActive: function() {
        var e = window.location.pathname;
        if (/\/tags\/.*?\//.test(e)) {
            if (document.querySelector("#tag-page-tags")) {
                $("a").removeClass("select");
                var target = document.querySelectorAll("[data-url='" + e + "']")[0];
                target && target.classList.add("select");
            }
        }
    },
    categoriesBarActive: function() {
        var barWrap = document.querySelector("#category-bar");
        var bar = document.getElementById("category-bar-items");
        if (!barWrap || !bar) return;
        $(".category-bar-item").removeClass("select");
        var e = decodeURIComponent(window.location.pathname);
        var activeEl = null;
        if (/^\/$|^\/page\/\d+\/?$/.test(e)) {
            activeEl = document.getElementById("category-bar-home");
        } else if (/\/categories\/.+?\//.test(e)) {
            var clean = e.replace(/\/page\/\d+\/?$/, "/");
            var parts = clean.split("/").filter(Boolean);
            var t = parts[parts.length - 1];
            activeEl = document.getElementById(t);
        }
        if (activeEl) activeEl.classList.add("select");

        // Restore exact scrollLeft across PJAX/reload so the bar never resets to 0
        try {
            var saved = sessionStorage.getItem("catBarScrollLeft");
            if (saved !== null) {
                bar.scrollLeft = parseFloat(saved) || 0;
            }
        } catch (err) {}

        // Guarantee the active category pill is clearly visible (e.g. direct URL or nav menu click)
        if (activeEl) {
            var itemLeft = activeEl.offsetLeft;
            var itemRight = itemLeft + activeEl.offsetWidth;
            var viewLeft = bar.scrollLeft;
            var viewRight = viewLeft + bar.clientWidth;
            var pad = 28;
            if (activeEl.id === "category-bar-home") {
                bar.scrollLeft = 0;
            } else if (itemLeft < viewLeft + pad || itemRight > viewRight - pad) {
                var targetLeft = itemLeft - (bar.clientWidth - activeEl.offsetWidth) / 2;
                bar.scrollLeft = Math.max(0, Math.min(targetLeft, bar.scrollWidth - bar.clientWidth));
            }
            try { sessionStorage.setItem("catBarScrollLeft", String(bar.scrollLeft)); } catch (err) {}
        }

        // Continuously save scroll position when user scrolls or clicks a category pill
        if (!bar.dataset.scrollBound) {
            bar.dataset.scrollBound = "1";
            var savePos = function() {
                try { sessionStorage.setItem("catBarScrollLeft", String(bar.scrollLeft)); } catch (err) {}
            };
            bar.addEventListener("scroll", savePos, { passive: true });
            bar.addEventListener("click", savePos, true);
        }
    },
    initAsideCategories: function() {
        var list = document.getElementById("aside-cat-list");
        if (!list) return;
        var card = list.closest(".card-categories");
        var toggleAllBtn = card ? card.querySelector(".cat-toggle-all-btn") : null;

        var syncToggleAllBtn = function() {
            if (!toggleAllBtn) return;
            var parents = list.querySelectorAll("li.card-category-list-item.parent");
            var openCount = list.querySelectorAll("li.card-category-list-item.parent.is-open").length;
            var allOpen = parents.length > 0 && openCount === parents.length;
            toggleAllBtn.classList.toggle("is-all-open", allOpen);
            toggleAllBtn.setAttribute("title", allOpen ? "收起全部" : "展开全部");
            toggleAllBtn.setAttribute("aria-label", allOpen ? "收起全部分类" : "展开全部分类");
            var ic = toggleAllBtn.querySelector("i");
            if (ic) ic.className = allOpen ? "fas fa-angles-up" : "fas fa-angles-down";
        };

        // Reset to clean collapsed state first, then highlight & auto-expand ONLY the active branch
        list.querySelectorAll("li.card-category-list-item.parent").forEach(function(li) {
            li.classList.remove("is-open");
            var b = li.querySelector(".cat-expand-btn");
            if (b) b.setAttribute("aria-expanded", "false");
        });
        var curPath = decodeURIComponent(window.location.pathname).replace(/\/page\/\d+\/?$/, "/");
        list.querySelectorAll(".card-category-list-link").forEach(function(link) {
            var href = decodeURIComponent(link.getAttribute("href") || "");
            var matched = href && curPath === href;
            link.classList.toggle("is-active", matched);
            if (matched) {
                var parentLi = link.closest("li.card-category-list-item.parent");
                if (parentLi) {
                    parentLi.classList.add("is-open");
                    var b = parentLi.querySelector(".cat-expand-btn");
                    if (b) b.setAttribute("aria-expanded", "true");
                }
            }
        });
        syncToggleAllBtn();

        // Bind a single document-level delegated handler (works reliably in Chrome & Safari + across PJAX)
        if (!window.__asideCatDelegated) {
            window.__asideCatDelegated = true;
            document.addEventListener("click", function(ev) {
                var expandBtn = ev.target.closest("#aside-cat-list .cat-expand-btn");
                if (expandBtn) {
                    ev.preventDefault();
                    ev.stopPropagation();
                    var curList = document.getElementById("aside-cat-list");
                    var li = expandBtn.closest("li.card-category-list-item.parent");
                    if (!curList || !li) return;
                    var willOpen = !li.classList.contains("is-open");
                    // Accordion behavior: collapse sibling branches so layout stays neat & orderly
                    curList.querySelectorAll("li.card-category-list-item.parent.is-open").forEach(function(other) {
                        if (other !== li) {
                            other.classList.remove("is-open");
                            var ob = other.querySelector(".cat-expand-btn");
                            if (ob) ob.setAttribute("aria-expanded", "false");
                        }
                    });
                    li.classList.toggle("is-open", willOpen);
                    expandBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
                    var c = curList.closest(".card-categories");
                    var tb = c ? c.querySelector(".cat-toggle-all-btn") : null;
                    if (tb) {
                        var ps = curList.querySelectorAll("li.card-category-list-item.parent");
                        var oc = curList.querySelectorAll("li.card-category-list-item.parent.is-open").length;
                        var ao = ps.length > 0 && oc === ps.length;
                        tb.classList.toggle("is-all-open", ao);
                        tb.setAttribute("title", ao ? "收起全部" : "展开全部");
                        var ic = tb.querySelector("i");
                        if (ic) ic.className = ao ? "fas fa-angles-up" : "fas fa-angles-down";
                    }
                    return;
                }
                var allBtn = ev.target.closest(".card-categories .cat-toggle-all-btn");
                if (allBtn) {
                    ev.preventDefault();
                    ev.stopPropagation();
                    var curList2 = document.getElementById("aside-cat-list");
                    if (!curList2) return;
                    var parents = curList2.querySelectorAll("li.card-category-list-item.parent");
                    var openCount = curList2.querySelectorAll("li.card-category-list-item.parent.is-open").length;
                    var expandAll = openCount < parents.length;
                    parents.forEach(function(li) {
                        li.classList.toggle("is-open", expandAll);
                        var b = li.querySelector(".cat-expand-btn");
                        if (b) b.setAttribute("aria-expanded", expandAll ? "true" : "false");
                    });
                    allBtn.classList.toggle("is-all-open", expandAll);
                    allBtn.setAttribute("title", expandAll ? "收起全部" : "展开全部");
                    var ic2 = allBtn.querySelector("i");
                    if (ic2) ic2.className = expandAll ? "fas fa-angles-up" : "fas fa-angles-down";
                }
            });
        }
    },
    // addFriendLinksInFooter: function() {
    //     fetch("/zhheo/friendlink.json").then((e=>e.json())).then((e=>{
    //         var t = []
    //           , o = -1;
    //         for (a=1;a<5;a++) {
    //             const i = e.link_list;
    //             for (let n = 0; n < Math.min(i.length, 1); n++) {
    //                 let n = Math.floor(Math.random() * i.length);
    //                 for (; n === o && i.length > 1; )
    //                     n = Math.floor(Math.random() * i.length);
    //                 o = n,
    //                 t.push({
    //                     name: i[n].name,
    //                     link: i[n].link
    //                 }),
    //                 i.splice(n, 1)
    //             }
    //         }
    //         t.pop();
    //         var n = "";
    //         for (let e = 0; e < t.length; ++e) {
    //             var a = t[e];
    //             n += `<a class='footer-item' href='${a.link}'  target="_blank" rel="noopener nofollow">${a.name}</a>`
    //         }
    //         n += "<a class='footer-item' href='/link/'>更多</a>",
    //         document.getElementById("friend-links-in-footer").innerHTML = n
    //     }
    //     ))
    // },
    stopImgRightDrag: function() {
        $("img").on("dragstart", (function() {
            return !1
        }
        ))
    },
    topPostScroll: function() {
        if (document.getElementById("recent-post-top")) {
            let e = document.getElementById("recent-post-top");
            e.addEventListener("mousewheel", (function(t) {
                e.scrollLeft += -t.wheelDelta / 2,
                document.body.clientWidth < 1300 && t.preventDefault()
            }
            ), !1)
        }
    },
    sayhi: function() {
        document.querySelector("#author-info__sayhi") && (document.getElementById("author-info__sayhi").innerHTML = "👋 Hello, I'm Zijian!")
    },
    addTag: function() {
        document.querySelector(".heo-tag-new") && $(".heo-tag-new").append('<sup class="heo-tag heo-tag-new-view">N</sup>'),
        document.querySelector(".heo-tag-hot") && $(".heo-tag-hot").append('<sup class="heo-tag heo-tag-hot-view">H</sup>')
    },
    qrcodeCreate: function() {
        if (document.getElementById("qrcode")) {
            document.getElementById("qrcode").innerHTML = "";
            new QRCode(document.getElementById("qrcode"),{
                text: window.location.href,
                width: 250,
                height: 250,
                colorDark: "#000",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.H
            })
        }
    },
    reflashEssayWaterFall: function() {
        document.querySelector("#waterfall") && setTimeout((function() {
            waterfall("#waterfall"),
            document.getElementById("waterfall").classList.add("show")
        }
        ), 500)
    },
    chageTimeFormate: function() {
        for (var e = document.getElementsByTagName("time"), t = 0; t < e.length; t++) {
            var n = e[t].getAttribute("datetime");
            if (!n) continue;
            var a = new Date(n);
            if (isNaN(a.getTime())) continue;
            var y = a.getFullYear();
            var m = String(a.getMonth() + 1).padStart(2, "0");
            var d = String(a.getDate()).padStart(2, "0");
            e[t].textContent = y + "-" + m + "-" + d;
        }
    },
    downloadImage: function(e, t) {
        rm.hideRightMenu(),
        0 == rm.downloadimging ? (rm.downloadimging = !0,
        acy.snackbarShow("正在下载中，请稍后", !1, 1e4),
        setTimeout((function() {
            let o = new Image;
            o.setAttribute("crossOrigin", "anonymous"),
            o.onload = function() {
                let e = document.createElement("canvas");
                e.width = o.width,
                e.height = o.height,
                e.getContext("2d").drawImage(o, 0, 0, o.width, o.height);
                let n = e.toDataURL("image/png")
                  , a = document.createElement("a")
                  , l = new MouseEvent("click");
                a.download = t || "photo",
                a.href = n,
                a.dispatchEvent(l)
            }
            ,
            o.src = e,
            acy.snackbarShow("图片已添加盲水印，请遵守版权协议"),
            rm.downloadimging = !1
        }
        ), 100)) : acy.snackbarShow("有正在进行中的下载，请稍后再试")
    },
    switchCommentBarrage: function() {
        document.querySelector(".comment-barrage") && ($(".comment-barrage").is(":visible") ? ($(".comment-barrage").hide(),
        $(".menu-commentBarrage-text").text("显示热评"),
        document.querySelector("#consoleCommentBarrage").classList.remove("on"),
        localStorage.setItem("commentBarrageSwitch", "false")) : $(".comment-barrage").is(":hidden") && ($(".comment-barrage").show(),
        $(".menu-commentBarrage-text").text("关闭热评"),
        document.querySelector("#consoleCommentBarrage").classList.add("on"),
        localStorage.removeItem("commentBarrageSwitch"))),
        rm.hideRightMenu()
    },
    // hidecookie: function() {
    //     heo_cookiesTime = setTimeout((()=>{
    //         document.getElementById("cookies-window").classList.add("cw-hide"),
    //         setTimeout((()=>{
    //             $("#cookies-window").hide()
    //         }
    //         ), 1e3)
    //     }
    //     ), 3e3)
    // },
    hideTodayCard: function() {
        document.getElementById("todayCard") && document.getElementById("todayCard").classList.add("hide")
    },
    changeThemeColor: function(e) {
        null !== document.querySelector('meta[name="theme-color"]') && (document.querySelector('meta[name="theme-color"]').setAttribute("content", e),
        document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]').setAttribute("content", e))
    },
    initThemeColor: function() {
        const e = window.scrollY || document.documentElement.scrollTop;
        if (heo.is_Post()) {
            if (e > 0) {
                let e = getComputedStyle(document.documentElement).getPropertyValue("--heo-card-bg");
                heo.changeThemeColor(e)
            } else if (0 === e) {
                let e = getComputedStyle(document.documentElement).getPropertyValue("--heo-main");
                heo.changeThemeColor(e)
            }
        } else if (e > 0) {
            let e = getComputedStyle(document.documentElement).getPropertyValue("--heo-card-bg");
            heo.changeThemeColor(e)
        } else if (0 === e) {
            let e = getComputedStyle(document.documentElement).getPropertyValue("--heo-background");
            heo.changeThemeColor(e)
        }
    },
    jumpTo: function(e) {
        $(document).ready((function() {
            $("html,body").animate({
                scrollTop: $(e).eq(i).offset().top
            }, 500)
        }
        ))
    },
    // showLoading: function() {
    //     document.querySelector("#loading-box").classList.remove("loaded");
    //     let e = getComputedStyle(document.documentElement).getPropertyValue("--heo-card-bg");
    //     heo.changeThemeColor(e)
    // },
    // hideLoading: function() {
    //     document.querySelector("#loading-box").classList.add("loaded")
    //     // heoGPT.aiExplanation()
    // },
    initMusicControls: function() {
        var navMusic = document.getElementById("nav-music");
        if (!navMusic || navMusic.querySelector(".nav-music-controls")) return;
        var controls = document.createElement("div");
        controls.className = "nav-music-controls";
        controls.innerHTML =
            '<button type="button" class="nm-btn" data-act="prev" title="上一首" aria-label="上一首"><i class="fas fa-backward-step"></i></button>' +
            '<button type="button" class="nm-btn nm-play" data-act="toggle" title="播放 / 暂停" aria-label="播放或暂停"><i class="fas fa-play"></i></button>' +
            '<button type="button" class="nm-btn" data-act="next" title="下一首" aria-label="下一首"><i class="fas fa-forward-step"></i></button>';
        controls.addEventListener("click", function(ev) {
            ev.stopPropagation();
            var btn = ev.target.closest(".nm-btn");
            if (!btn) return;
            var act = btn.getAttribute("data-act");
            if (act === "prev") heo.musicSkipBack();
            else if (act === "next") heo.musicSkipForward();
            else if (act === "toggle") heo.musicToggle();
        });
        navMusic.appendChild(controls);
        heo.syncMusicPlayIcon();
    },
    initMusicPage: function() {
        var page = document.querySelector("#page.music-page");
        if (!page) return;
        // Wire segmented tabs
        var tabs = page.querySelectorAll(".music-tab");
        var sections = page.querySelectorAll(".music-section");
        tabs.forEach(function(tab) {
            if (tab.dataset.bound) return;
            tab.dataset.bound = "1";
            tab.addEventListener("click", function() {
                var target = tab.getAttribute("data-target");
                tabs.forEach(function(t) {
                    var on = t.getAttribute("data-target") === target;
                    t.classList.toggle("active", on);
                    t.setAttribute("aria-selected", on ? "true" : "false");
                });
                sections.forEach(function(sec) {
                    sec.classList.toggle("active", sec.getAttribute("data-source") === target);
                });
            });
        });
        // Enhance each Meting APlayer with transport buttons + live counts + playing glow
        sections.forEach(function(sec) {
            var src = sec.getAttribute("data-source");
            var meting = sec.querySelector("meting-js");
            if (!meting || meting.dataset.mpEnhanced) return;
            var tries = 0;
            var enhance = function() {
                var ap = meting.aplayer;
                var ctrl = meting.querySelector(".aplayer-controller");
                var body = meting.querySelector(".aplayer-body");
                if (!ap || !ctrl || !body) {
                    if (++tries < 60) setTimeout(enhance, 250);
                    return;
                }
                if (meting.dataset.mpEnhanced) return;
                meting.dataset.mpEnhanced = "1";

                // Populate track count badge
                var countEl = page.querySelector('[data-count="' + src + '"]');
                if (countEl && ap.list && ap.list.audios) {
                    countEl.textContent = ap.list.audios.length + " 首";
                }

                // Inject decorative translucent music note watermark inside dark stage
                if (!body.querySelector(".mp-watermark")) {
                    var wm = document.createElement("i");
                    wm.className = "fas fa-music mp-watermark";
                    wm.setAttribute("aria-hidden", "true");
                    body.appendChild(wm);
                }

                // Inject transport buttons (Prev / Play-Pause / Next)
                if (!ctrl.querySelector(".mp-transport")) {
                    var tr = document.createElement("div");
                    tr.className = "mp-transport";
                    tr.innerHTML =
                        '<button type="button" class="mp-btn" data-act="prev" title="上一首" aria-label="上一首"><i class="fas fa-backward-step"></i></button>' +
                        '<button type="button" class="mp-btn mp-play" data-act="toggle" title="播放 / 暂停" aria-label="播放或暂停"><i class="fas fa-play"></i></button>' +
                        '<button type="button" class="mp-btn" data-act="next" title="下一首" aria-label="下一首"><i class="fas fa-forward-step"></i></button>';
                    tr.addEventListener("click", function(ev) {
                        ev.stopPropagation();
                        var btn = ev.target.closest(".mp-btn");
                        if (!btn) return;
                        var act = btn.getAttribute("data-act");
                        if (act === "prev") ap.skipBack();
                        else if (act === "next") ap.skipForward();
                        else if (act === "toggle") ap.toggle();
                    });
                    ctrl.insertBefore(tr, ctrl.firstChild);
                }

                var syncState = function() {
                    var playing = ap.audio && !ap.audio.paused;
                    body.classList.toggle("is-playing", !!playing);
                    var icon = ctrl.querySelector(".mp-play i");
                    if (icon) icon.className = playing ? "fas fa-pause" : "fas fa-play";
                };
                ap.on("play", syncState);
                ap.on("pause", syncState);
                ap.on("ended", syncState);
                syncState();

                // Replace clunky default APlayer utility icons with crisp Apple/Lucide stroke SVGs
                var ICONS = {
                    volUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
                    volDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
                    volOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>',
                    shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
                    orderList: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
                    loopAll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 2 21 6 17 10"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><polyline points="7 22 3 18 7 14"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
                    loopOne: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 2 21 6 17 10"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><polyline points="7 22 3 18 7 14"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/><path d="M11 10h1v4"/></svg>',
                    loopNone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 2 21 6 17 10"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><polyline points="7 22 3 18 7 14"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/><line x1="2" y1="2" x2="22" y2="22"/></svg>'
                };
                var syncUtilIcons = function() {
                    var tpl = ap.template || {};
                    if (tpl.volumeButton) {
                        var muted = ap.audio.muted || ap.audio.volume === 0;
                        tpl.volumeButton.innerHTML = muted ? ICONS.volOff : (ap.audio.volume >= 0.7 ? ICONS.volUp : ICONS.volDown);
                        tpl.volumeButton.classList.toggle("is-dim", muted);
                        tpl.volumeButton.title = muted ? "取消静音" : "静音";
                    }
                    if (tpl.order) {
                        var isRand = ap.options.order === "random";
                        tpl.order.innerHTML = isRand ? ICONS.shuffle : ICONS.orderList;
                        tpl.order.title = isRand ? "随机播放（点击切换顺序）" : "顺序播放（点击切换随机）";
                    }
                    if (tpl.loop) {
                        var lp = ap.options.loop;
                        tpl.loop.innerHTML = lp === "one" ? ICONS.loopOne : (lp === "none" ? ICONS.loopNone : ICONS.loopAll);
                        tpl.loop.classList.toggle("is-dim", lp === "none");
                        tpl.loop.classList.toggle("is-accent", lp === "one");
                        tpl.loop.title = lp === "one" ? "单曲循环" : (lp === "none" ? "不循环" : "列表循环");
                    }
                };
                var deferSync = function() { setTimeout(syncUtilIcons, 0); };
                if (ap.template) {
                    ap.template.volumeButton && ap.template.volumeButton.addEventListener("click", deferSync);
                    ap.template.order && ap.template.order.addEventListener("click", deferSync);
                    ap.template.loop && ap.template.loop.addEventListener("click", deferSync);
                    ap.template.volumeBarWrap && ap.template.volumeBarWrap.addEventListener("click", deferSync);
                }
                ap.on("volumechange", deferSync);
                syncUtilIcons();
            };
            enhance();
        });
    },
    syncMusicPlayIcon: function() {
        var playIcon = document.querySelector("#nav-music .nm-play i");
        if (!playIcon) return;
        playIcon.className = heo_musicPlaying ? "fas fa-pause" : "fas fa-play";
    },
    musicToggle: function() {
        const meting = document.querySelector("#nav-music meting-js");
        if (!meting || !meting.aplayer) {
            acy.snackbarShow("音乐播放器加载中，请稍后再试", false, 2000);
            typeof rm !== "undefined" && rm.hideRightMenu();
            return;
        }
        heo_musicPlaying ? (document.querySelector("#nav-music") && document.querySelector("#nav-music").classList.remove("playing"),
        document.getElementById("menu-music-toggle") && (document.getElementById("menu-music-toggle").innerHTML = '<i class="heofont icon-play-fill"></i><span>播放音乐</span>'),
        document.getElementById("nav-music-hoverTips") && (document.getElementById("nav-music-hoverTips").innerHTML = "音乐已暂停"),
        document.querySelector("#consoleMusic") && document.querySelector("#consoleMusic").classList.remove("on"),
        heo_musicPlaying = !1) : (document.querySelector("#nav-music") && document.querySelector("#nav-music").classList.add("playing"),
        document.getElementById("menu-music-toggle") && (document.getElementById("menu-music-toggle").innerHTML = '<i class="heofont icon-pause-fill"></i><span>暂停音乐</span>'),
        document.querySelector("#consoleMusic") && document.querySelector("#consoleMusic").classList.add("on"),
        heo_musicPlaying = !0),
        heo.syncMusicPlayIcon(),
        meting.aplayer.toggle(),
        typeof rm !== "undefined" && rm.hideRightMenu()
    },
    musicSkipBack: function() {
        const meting = document.querySelector("meting-js");
        if (meting && meting.aplayer) {
            meting.aplayer.skipBack();
            if (!heo_musicPlaying) {
                heo_musicPlaying = !0;
                document.querySelector("#nav-music") && document.querySelector("#nav-music").classList.add("playing");
                heo.syncMusicPlayIcon();
            }
        }
        typeof rm !== "undefined" && rm.hideRightMenu()
    },
    musicSkipForward: function() {
        const meting = document.querySelector("meting-js");
        if (meting && meting.aplayer) {
            meting.aplayer.skipForward();
            if (!heo_musicPlaying) {
                heo_musicPlaying = !0;
                document.querySelector("#nav-music") && document.querySelector("#nav-music").classList.add("playing");
                heo.syncMusicPlayIcon();
            }
        }
        typeof rm !== "undefined" && rm.hideRightMenu()
    },
    musicGetName: function() {
        for (var e = $(".aplayer-title"), t = [], o = e.length - 1; o >= 0; o--)
            t[o] = e[o].innerText;
        return t[0]
    },
    showConsole: function() {
        document.querySelector("#console").classList.add("show"),
        heo.initConsoleState()
    },
    hideConsole: function() {
        document.querySelector("#console").classList.remove("show")
    },
    keyboardToggle: function() {
        heo_keyboard ? (heo_keyboard = !1,
        document.querySelector("#consoleKeyboard").classList.remove("on"),
        localStorage.setItem("keyboardToggle", "false")) : (heo_keyboard = !0,
        document.querySelector("#consoleKeyboard").classList.add("on"),
        localStorage.setItem("keyboardToggle", "true"))
    },
    scrollTo: function(e) {
        const t = document.getElementById(e);
        if (t) {
            const e = t.getBoundingClientRect().top + window.pageYOffset - 80
              , o = window.pageYOffset
              , n = e - o;
            let a = null;
            window.requestAnimationFrame((function e(t) {
                a || (a = t);
                const l = t - a
                  , i = (c = Math.min(l / 600, 1)) < .5 ? 2 * c * c : (4 - 2 * c) * c - 1;
                var c;
                window.scrollTo(0, o + n * i),
                l < 600 && window.requestAnimationFrame(e)
            }
            ))
        }
    },
    hideAsideBtn: ()=>{
        const e = document.documentElement.classList;
        e.contains("hide-aside") ? saveToLocal.set("aside-status", "show", 2) : saveToLocal.set("aside-status", "hide", 2),
        e.toggle("hide-aside"),
        e.contains("hide-aside") ? document.querySelector("#consoleHideAside").classList.add("on") : document.querySelector("#consoleHideAside").classList.remove("on")
    }
    ,
    initConsoleState: function() {
        document.documentElement.classList.contains("hide-aside") ? document.querySelector("#consoleHideAside").classList.add("on") : document.querySelector("#consoleHideAside").classList.remove("on")
    },
    removeBodyPaceClass: function() {
        $("body").removeClass(),
        $("body").addClass("pace-done")
    },
    toPage: function() {
        console.log("执行跳转");
        var e = document.querySelectorAll(".page-number")
          , t = parseInt(e[e.length - 1].innerHTML)
          , o = document.getElementById("toPageText")
          , n = parseInt(o.value);
        if (!isNaN(n) && n > 0 && "0" !== ("" + n)[0] && n <= t) {
            var a = "/page/" + n + "/";
            document.getElementById("toPageButton").href = a
        }
    },
    changeSayHelloText: function() {
        const e = ["♎️ 90 后，天秤座", "💻 C++ 程序员", "🚗 汽车嵌入式软件工程师", "🎵 喜欢听八九十年代的老歌", "🚴‍♀️ 喜欢骑行", "📷 喜欢摄影", "😎 年会中过 iPhone", "💥 东南大学 CF 战队 ACE", "💥 西南交大 CF 战队 MVP", "🎴 炉石竞技场 12 胜", "🤫 学过两年二胡"]
          , t = document.getElementById("author-info__sayhi");
        let o = e[Math.floor(Math.random() * e.length)];
        for (; o === lastSayHello; )
            o = e[Math.floor(Math.random() * e.length)];
        t.textContent = o,
        lastSayHello = o
    },
    scrollCategoryBarToRight: function() {
        var e = document.getElementById("category-bar-items")
          , t = document.getElementById("category-bar-next");
        function o() {
            t && (t.style.transform = e.scrollLeft + e.clientWidth >= e.scrollWidth ? "rotate(180deg)" : "")
        }
        e.addEventListener("scroll", o);
        var n = e.clientWidth;
        e && (e.scrollLeft + e.clientWidth >= e.scrollWidth ? (e.scroll({
            left: 0,
            behavior: "smooth"
        }),
        t.style.transform = "",
        e.removeEventListener("scroll", o)) : (e.scrollBy({
            left: n,
            behavior: "smooth"
        }),
        t.style.transform = ""))
    },
    addRandomCommentInfo: function() {
        const e = `${adjectives[Math.floor(Math.random() * adjectives.length)]}${vegetablesAndFruits[Math.floor(Math.random() * vegetablesAndFruits.length)]}`;
        !function() {
            for (var t = ["#author", "input[name='comname']", "#inpName", "input[name='author']", "#ds-dialog-name", "#name", "input[name='nick']", "#comment_author"], o = ["#mail", "#email", "input[name='commail']", "#inpEmail", "input[name='email']", "#ds-dialog-email", "input[name='mail']", "#comment_email"], n = 0; n < t.length; n++) {
                var a = document.querySelector(t[n]);
                if (null != a) {
                    a.value = e,
                    a.dispatchEvent(new Event("input")),
                    a.dispatchEvent(new Event("change"));
                    break
                }
            }
            for (var l = 0; l < o.length; l++) {
                var i = document.querySelector(o[l]);
                if (null != i) {
                    i.value = GLOBAL_CONFIG.twikoo.visitor,
                    i.dispatchEvent(new Event("input")),
                    i.dispatchEvent(new Event("change"));
                    break
                }
            }
        }();
        var t = document.getElementsByClassName("el-textarea__inner")[0];
        t.focus(),
        t.setSelectionRange(-1, -1)
    },
    // addPowerLinksInPostRightSide: async function() {
    //     const e = document.getElementById("power-star-image")
    //       , t = document.getElementById("power-star")
    //       , o = document.getElementById("power-star-title")
    //       , n = document.getElementById("power-star-desc");
    //     if (t && e && o && n)
    //         try {
    //             const a = await fetch("/zhheo/powerlink.json")
    //               , l = await a.json()
    //               , i = heo.getRandomInt(0, l[0].link_list.length)
    //               , c = l[0].link_list[i];
    //             e.style.backgroundImage = `url(${c.avatar})`,
    //             t.href = c.link,
    //             o.innerText = c.name,
    //             n.innerText = c.descr
    //         } catch (e) {}
    // },
    getRandomInt: function(e, t) {
        return Math.floor(Math.random() * (t - e)) + e
    },
    addCommentCount: function(e) {
        var t = document.getElementsByClassName("comment-headline");
        t.length > 0 && twikoo.getCommentsCount({
            envId: GLOBAL_CONFIG.twikoo.envId,
            urls: [window.location.pathname],
            includeReply: !0
        }).then((function(o) {
            for (var n = 0; n < t.length; n++) {
                var a = t[n]
                  , l = a.getElementsByTagName("span")[0];
                if (l) {
                    var i = document.createElement("span");
                    i.innerText = " (" + e + ")",
                    a.insertBefore(i, l.nextSibling)
                }
            }
        }
        )).catch((function(e) {
            console.error(e)
        }
        ))
    }
};
const adjectives = ["美丽的", "英俊的", "聪明的", "勇敢的", "可爱的", "慷慨的", "善良的", "可靠的", "开朗的", "成熟的", "稳重的", "真诚的", "幽默的", "豁达的", "有趣的", "活泼的", "优雅的", "敏捷的", "温柔的", "温暖的", "敬业的", "细心的", "耐心的", "深沉的", "朴素的", "含蓄的", "率直的", "开放的", "务实的", "坚强的", "自信的", "谦虚的", "文静的", "深刻的", "纯真的", "朝气蓬勃的", "慎重的", "大方的", "顽强的", "迷人的", "机智的", "善解人意的", "富有想象力的", "有魅力的", "独立的", "好奇的", "干净的", "宽容的", "尊重他人的", "体贴的", "守信的", "有耐性的", "有责任心的", "有担当的", "有远见的", "有智慧的", "有眼光的", "有冒险精神的", "有爱心的", "有同情心的", "喜欢思考的", "喜欢学习的", "具有批判性思维的", "善于表达的", "善于沟通的", "善于合作的", "善于领导的", "有激情的", "有幽默感的", "有思想的", "有个性的", "有正义感的", "有责任感的", "有创造力的", "有想象力的", "有艺术细胞的", "有团队精神的", "有协调能力的", "有决策能力的", "有组织能力的", "有学习能力的", "有执行能力的", "有分析能力的", "有逻辑思维的", "有创新能力的", "有专业素养的", "有商业头脑的"]
  , vegetablesAndFruits = ["萝卜", "白菜", "芹菜", "生菜", "青椒", "辣椒", "茄子", "豆角", "黄瓜", "西红柿", "洋葱", "大蒜", "土豆", "南瓜", "豆腐", "韭菜", "花菜", "西兰花", "蘑菇", "金针菇", "苹果", "香蕉", "橙子", "柠檬", "猕猴桃", "草莓", "葡萄", "桃子", "杏子", "李子", "石榴", "西瓜", "哈密瓜", "蜜瓜", "樱桃", "蓝莓", "柿子", "橄榄", "柚子", "火龙果"];
$(document).ready((function() {
    initBlog()
}
)),
document.addEventListener("pjax:complete", (function() {
    // heoGPTIsRunning = !1,
    // heo_aiPostExplanation = "",
    // aiTalkMode = !1,
    // heoGPTModel = "HeoGPT",
    initBlog()
}
)),
document.addEventListener("pjax:click", (function() {
    console.log("pjax:click")
    // heoGPT_timeoutId && clearTimeout(heoGPT_timeoutId),
    // heoGPT_observer && heoGPT_observer.disconnect()
}
)),
// 如果你想使用主题的话,请留下这一行,谢谢
console.log(
  "\n %c Acrylic-Dev v1.0.3 %c https://github.com/hexo-theme-acrylic/hexo-theme-acrylic \n",
  "color: #ffffff; background: #425aef; padding:5px 0; border-radius: 3px; font-size: 15px;",
  "color: #425aef; background: #ffffff; padding:5px 0; border-radius: 0 3px 3px 0;"
);
