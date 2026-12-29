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
        var metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) metaTheme.setAttribute("content", e);
        var appleStatus = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
        if (appleStatus) {
            var isDark = document.documentElement.getAttribute("data-theme") === "dark";
            appleStatus.setAttribute("content", isDark ? "black" : "default");
        }
    },
    initThemeColor: function() {
        var isDark = document.documentElement.getAttribute("data-theme") === "dark";
        var bg = getComputedStyle(document.documentElement).getPropertyValue("--heo-background").trim() || (isDark ? "#18171d" : "#f7f9fe");
        heo.changeThemeColor(bg);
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
        var navRight = document.getElementById("nav-right");
        if (navRight && !document.getElementById("nav-music-btn")) {
            var wrap = document.createElement("div");
            wrap.className = "nav-button";
            wrap.id = "nav-music-btn";
            wrap.innerHTML =
                '<button type="button" class="site-page nav-music-trigger" title="音乐播放器" aria-label="打开音乐播放器" aria-expanded="false" aria-controls="nav-music-popover">' +
                '  <i class="fas fa-music nm-note-icon" aria-hidden="true"></i>' +
                '  <span class="nm-eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
                '</button>';
            var searchBtn = document.getElementById("search-button");
            if (searchBtn && searchBtn.parentNode === navRight) {
                navRight.insertBefore(wrap, searchBtn);
            } else {
                navRight.insertBefore(wrap, navRight.firstChild);
            }
            wrap.querySelector("button").addEventListener("click", function(ev) {
                ev.stopPropagation();
                heo.toggleMusicPopover();
            });
        }

        // Persistent popover directly under document.body (survives PJAX page switches!)
        if (!document.getElementById("nav-music-popover")) {
            var pop = document.createElement("div");
            pop.id = "nav-music-popover";
            pop.setAttribute("role", "dialog");
            pop.setAttribute("aria-label", "迷你音乐播放器");
            pop.setAttribute("aria-hidden", "true");
            pop.innerHTML =
                '<div class="nmp-top">' +
                '  <div class="nmp-cover" id="nmp-cover"><i class="fas fa-music" aria-hidden="true"></i></div>' +
                '  <div class="nmp-info">' +
                '    <div class="nmp-title" id="nmp-title">网易云歌单</div>' +
                '    <div class="nmp-artist" id="nmp-artist">点击下方播放</div>' +
                '  </div>' +
                '  <a class="nmp-page-link" href="/music/" title="打开完整歌单页" aria-label="打开完整歌单页">歌单 <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i></a>' +
                '</div>' +
                '<div class="nmp-progress-row">' +
                '  <span class="nmp-time" id="nmp-cur">0:00</span>' +
                '  <div class="nmp-bar" id="nmp-bar" role="slider" tabindex="0" aria-label="播放进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="nmp-bar-fill" id="nmp-bar-fill"></div></div>' +
                '  <span class="nmp-time" id="nmp-dur">0:00</span>' +
                '</div>' +
                '<div class="nmp-controls">' +
                '  <button type="button" class="nmp-btn" data-act="prev" title="上一首" aria-label="上一首"><i class="fas fa-backward-step" aria-hidden="true"></i></button>' +
                '  <button type="button" class="nmp-btn nmp-play" data-act="toggle" title="播放 / 暂停" aria-label="播放或暂停"><i class="fas fa-play" aria-hidden="true"></i></button>' +
                '  <button type="button" class="nmp-btn" data-act="next" title="下一首" aria-label="下一首"><i class="fas fa-forward-step" aria-hidden="true"></i></button>' +
                '</div>';
            document.body.appendChild(pop);

            pop.addEventListener("click", function(ev) {
                ev.stopPropagation();
                var btn = ev.target.closest(".nmp-btn");
                if (btn) {
                    var act = btn.getAttribute("data-act");
                    if (act === "prev") heo.musicSkipBack();
                    else if (act === "next") heo.musicSkipForward();
                    else if (act === "toggle") heo.musicToggle();
                    return;
                }
                var link = ev.target.closest(".nmp-page-link");
                if (link) heo.closeMusicPopover(false);
            });

            var bar = pop.querySelector("#nmp-bar");
            bar.addEventListener("click", function(ev) {
                var ap = heo.getActiveAPlayer();
                if (!ap || !ap.audio || !ap.audio.duration) return;
                var r = bar.getBoundingClientRect();
                var pct = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
                ap.seek(pct * ap.audio.duration);
            });
            bar.addEventListener("keydown", function(ev) {
                var ap = heo.getActiveAPlayer();
                if (!ap || !ap.audio || !ap.audio.duration) return;
                var step = 5;
                if (ev.key === "ArrowRight" || ev.key === "ArrowUp") {
                    ev.preventDefault();
                    ap.seek(Math.min(ap.audio.duration, (ap.audio.currentTime || 0) + step));
                } else if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") {
                    ev.preventDefault();
                    ap.seek(Math.max(0, (ap.audio.currentTime || 0) - step));
                }
            });
            window.addEventListener("resize", function() {
                var p = document.getElementById("nav-music-popover");
                if (p && p.classList.contains("open")) heo.positionMusicPopover();
            }, { passive: true });

            document.addEventListener("click", function(ev) {
                var p = document.getElementById("nav-music-popover");
                var t = document.getElementById("nav-music-btn");
                if (!p || !p.classList.contains("open")) return;
                if (p.contains(ev.target) || (t && t.contains(ev.target))) return;
                heo.closeMusicPopover(false);
            });
            window.addEventListener("keydown", function(ev) {
                if (ev.key === "Escape") {
                    var p = document.getElementById("nav-music-popover");
                    if (p && p.classList.contains("open")) {
                        ev.preventDefault();
                        heo.closeMusicPopover(true);
                    }
                }
            });
        }

        if (!window.__navMusicPjaxBound) {
            window.__navMusicPjaxBound = true;
            // Hand off playing page-local player (QQ / NetEase on /music/) to persistent globalAP before PJAX replaces #body-wrap
            document.addEventListener("pjax:send", function() {
                var act = heo._activeAPlayer;
                var glob = heo.getGlobalAPlayer();
                if (act && glob && act !== glob) {
                    try {
                        var wasPlaying = act.audio && !act.audio.paused;
                        var curTime = act.audio ? (act.audio.currentTime || 0) : 0;
                        var idx = act.list && typeof act.list.index === "number" ? act.list.index : 0;
                        var audios = act.list && act.list.audios ? act.list.audios.slice() : [];
                        if (wasPlaying && audios.length) {
                            act.pause();
                            glob.list.clear();
                            glob.list.add(audios);
                            glob.list.switch(idx);
                            heo._activeAPlayer = glob;
                            heo._activeSource = heo._activeSource || "网易云音乐";
                            glob.play();
                            if (curTime > 1) {
                                var seekOnce = function() {
                                    try { glob.seek(curTime); } catch (e) {}
                                    glob.audio && glob.audio.removeEventListener("canplay", seekOnce);
                                };
                                glob.audio && glob.audio.addEventListener("canplay", seekOnce);
                            }
                        } else {
                            heo._activeAPlayer = glob;
                            heo._activeSource = "网易云音乐";
                        }
                    } catch (e) {
                        heo._activeAPlayer = glob;
                        heo._activeSource = "网易云音乐";
                    }
                }
            });
            document.addEventListener("pjax:complete", function() {
                heo.initMusicControls();
                heo.syncMusicPlayIcon();
                heo.syncMusicMeta();
            });
        }

        heo.bindGlobalAPlayerEvents();
        heo.syncMusicPlayIcon();
    },
    getGlobalAPlayer: function() {
        var meting = document.querySelector("#nav-music meting-js");
        return meting && meting.aplayer ? meting.aplayer : null;
    },
    getActiveAPlayer: function() {
        var act = heo._activeAPlayer;
        if (act && act.container && document.contains(act.container)) {
            return act;
        }
        heo._activeAPlayer = heo.getGlobalAPlayer();
        if (!heo._activeSource) heo._activeSource = "网易云音乐";
        return heo._activeAPlayer;
    },
    pauseOtherAPlayers: function(exceptAp) {
        document.querySelectorAll("meting-js").forEach(function(m) {
            var ap = m.aplayer;
            if (ap && ap !== exceptAp && ap.audio && !ap.audio.paused) {
                try { ap.pause(); } catch (e) {}
            }
        });
    },
    setActiveAPlayer: function(ap, sourceName) {
        if (!ap) return;
        heo._activeAPlayer = ap;
        if (sourceName) heo._activeSource = sourceName;
        heo_musicPlaying = Boolean(ap.audio && !ap.audio.paused);
        heo.syncMusicPlayIcon();
        heo.syncMusicMeta();
    },
    formatMusicTime: function(sec) {
        if (!isFinite(sec) || sec < 0) return "0:00";
        var m = Math.floor(sec / 60);
        var s = Math.floor(sec % 60);
        return m + ":" + (s < 10 ? "0" : "") + s;
    },
    bindGlobalAPlayerEvents: function() {
        if (window.__globalAPlayerBound) return;
        var tries = 0;
        var poll = function() {
            var ap = heo.getGlobalAPlayer();
            if (!ap) {
                if (++tries < 80) setTimeout(poll, 300);
                return;
            }
            if (window.__globalAPlayerBound) return;
            window.__globalAPlayerBound = true;
            if (!heo._activeAPlayer) {
                heo._activeAPlayer = ap;
                heo._activeSource = "网易云音乐";
            }
            ap.on("play", function() {
                heo.pauseOtherAPlayers(ap);
                heo.setActiveAPlayer(ap, heo._activeSource || "网易云音乐");
            });
            ap.on("pause", function() {
                if (heo.getActiveAPlayer() === ap) {
                    heo_musicPlaying = false;
                    heo.syncMusicPlayIcon();
                    heo.syncMusicMeta();
                }
            });
            ap.on("ended", function() {
                if (heo.getActiveAPlayer() === ap) {
                    heo_musicPlaying = false;
                    heo.syncMusicPlayIcon();
                }
            });
            ap.on("listswitch", function() {
                if (heo.getActiveAPlayer() === ap) setTimeout(function() { heo.syncMusicMeta(); }, 60);
            });
            ap.on("loadeddata", function() {
                if (heo.getActiveAPlayer() === ap) heo.syncMusicMeta();
            });
            ap.on("timeupdate", function() {
                if (heo.getActiveAPlayer() === ap) heo.syncMusicMeta();
            });
            heo.syncMusicMeta();
        };
        poll();
    },
    syncMusicMeta: function() {
        var ap = heo.getActiveAPlayer();
        var titleEl = document.getElementById("nmp-title");
        var artistEl = document.getElementById("nmp-artist");
        var coverEl = document.getElementById("nmp-cover");
        var curEl = document.getElementById("nmp-cur");
        var durEl = document.getElementById("nmp-dur");
        var fillEl = document.getElementById("nmp-bar-fill");
        var barEl = document.getElementById("nmp-bar");
        if (!ap || !titleEl) return;
        var idx = ap.list && typeof ap.list.index === "number" ? ap.list.index : 0;
        var track = ap.list && ap.list.audios && ap.list.audios[idx];
        var srcLabel = heo._activeSource || "网易云音乐";
        if (track) {
            titleEl.textContent = track.name || "未知曲目";
            artistEl.textContent = (track.artist ? track.artist + " · " : "") + srcLabel;
            if (track.cover && coverEl) {
                var prev = coverEl.getAttribute("data-src");
                if (prev !== track.cover) {
                    coverEl.setAttribute("data-src", track.cover);
                    coverEl.innerHTML = '<img src="' + track.cover + '" alt="" />';
                }
            }
        }
        if (ap.audio) {
            var cur = ap.audio.currentTime || 0;
            var dur = ap.audio.duration || 0;
            var pct = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0;
            if (curEl) curEl.textContent = heo.formatMusicTime(cur);
            if (durEl) durEl.textContent = heo.formatMusicTime(dur);
            if (fillEl) fillEl.style.width = pct.toFixed(1) + "%";
            if (barEl) barEl.setAttribute("aria-valuenow", String(Math.round(pct)));
        }
    },
    positionMusicPopover: function() {
        var pop = document.getElementById("nav-music-popover");
        var btn = document.querySelector("#nav-music-btn button");
        if (!pop || !btn) return;
        var r = btn.getBoundingClientRect();
        var popW = pop.offsetWidth || 296;
        var btnCenter = r.left + r.width / 2;
        var left = Math.round(btnCenter - popW / 2);
        var maxLeft = window.innerWidth - popW - 12;
        left = Math.max(12, Math.min(left, maxLeft));
        pop.style.left = left + "px";
        pop.style.right = "auto";
        var arrowX = Math.max(20, Math.min(popW - 20, Math.round(btnCenter - left)));
        pop.style.setProperty("--nmp-arrow-x", arrowX + "px");
        pop.style.transformOrigin = arrowX + "px top";
    },
    toggleMusicPopover: function() {
        var pop = document.getElementById("nav-music-popover");
        if (!pop) return;
        if (pop.classList.contains("open")) {
            heo.closeMusicPopover(false);
        } else {
            heo.positionMusicPopover();
            heo.syncMusicMeta();
            pop.classList.add("open");
            pop.setAttribute("aria-hidden", "false");
            var btn = document.querySelector("#nav-music-btn button");
            if (btn) btn.setAttribute("aria-expanded", "true");
        }
    },
    closeMusicPopover: function(restoreFocus) {
        var pop = document.getElementById("nav-music-popover");
        if (!pop) return;
        pop.classList.remove("open");
        pop.setAttribute("aria-hidden", "true");
        var btn = document.querySelector("#nav-music-btn button");
        if (btn) {
            btn.setAttribute("aria-expanded", "false");
            if (restoreFocus) {
                requestAnimationFrame(function() { try { btn.focus(); } catch (e) {} });
            }
        }
    },
    initMusicPage: function() {
        var page = document.querySelector("#page.music-page");
        if (!page) return;
        var sections = page.querySelectorAll(".music-section");
        sections.forEach(function(sec) {
            var src = sec.getAttribute("data-source");
            var srcLabel = src === "qq" ? "QQ 音乐" : "网易云音乐";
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

                // Inject unified Apple-style 3-button transport row below progress bar (matching #nav-music-popover)
                var info = body.querySelector(".aplayer-info");
                if (info && !body.querySelector(".mp-transport")) {
                    var tr = document.createElement("div");
                    tr.className = "mp-transport";
                    tr.innerHTML =
                        '<button type="button" class="mp-btn" data-act="prev" title="上一首" aria-label="上一首"><i class="fas fa-backward-step" aria-hidden="true"></i></button>' +
                        '<button type="button" class="mp-btn mp-play" data-act="toggle" title="播放 / 暂停" aria-label="播放或暂停"><i class="fas fa-play" aria-hidden="true"></i></button>' +
                        '<button type="button" class="mp-btn" data-act="next" title="下一首" aria-label="下一首"><i class="fas fa-forward-step" aria-hidden="true"></i></button>';
                    tr.addEventListener("click", function(ev) {
                        ev.stopPropagation();
                        var btn = ev.target.closest(".mp-btn");
                        if (!btn) return;
                        var act = btn.getAttribute("data-act");
                        heo.setActiveAPlayer(ap, srcLabel);
                        if (act === "prev") {
                            heo.pauseOtherAPlayers(ap);
                            ap.skipBack();
                        } else if (act === "next") {
                            heo.pauseOtherAPlayers(ap);
                            ap.skipForward();
                        } else if (act === "toggle") {
                            if (ap.audio && ap.audio.paused) heo.pauseOtherAPlayers(ap);
                            ap.toggle();
                        }
                    });
                    body.appendChild(tr);
                }

                // Clicking album art also toggles playback cleanly
                var pic = body.querySelector(".aplayer-pic");
                if (pic && !pic.dataset.mpClickBound) {
                    pic.dataset.mpClickBound = "1";
                    pic.setAttribute("title", "点击播放 / 暂停");
                }

                var syncState = function() {
                    var playing = Boolean(ap.audio && !ap.audio.paused);
                    body.classList.toggle("is-playing", playing);
                    sec.classList.toggle("is-playing", playing);
                    var icon = body.querySelector(".mp-play i");
                    if (icon) icon.className = playing ? "fas fa-pause" : "fas fa-play";
                };

                ap.on("play", function() {
                    heo.pauseOtherAPlayers(ap);
                    syncState();
                    heo.setActiveAPlayer(ap, srcLabel);
                });
                ap.on("pause", function() {
                    syncState();
                    if (heo.getActiveAPlayer() === ap) {
                        heo_musicPlaying = false;
                        heo.syncMusicPlayIcon();
                        heo.syncMusicMeta();
                    }
                });
                ap.on("ended", function() {
                    syncState();
                    if (heo.getActiveAPlayer() === ap) {
                        heo_musicPlaying = false;
                        heo.syncMusicPlayIcon();
                    }
                });
                ap.on("listswitch", function() {
                    setTimeout(function() {
                        syncState();
                        if (heo.getActiveAPlayer() === ap) heo.syncMusicMeta();
                    }, 60);
                });
                ap.on("loadeddata", function() {
                    if (heo.getActiveAPlayer() === ap) heo.syncMusicMeta();
                });
                ap.on("timeupdate", function() {
                    if (heo.getActiveAPlayer() === ap) heo.syncMusicMeta();
                });
                syncState();
            };
            enhance();
        });
    },
    syncMusicPlayIcon: function() {
        var playIcon = document.querySelector("#nav-music-popover .nmp-play i");
        if (playIcon) {
            playIcon.className = heo_musicPlaying ? "fas fa-pause" : "fas fa-play";
        }
        var navBtn = document.querySelector("#nav-music-btn .nav-music-trigger");
        if (navBtn) {
            navBtn.classList.toggle("is-playing", Boolean(heo_musicPlaying));
            navBtn.setAttribute("aria-label", heo_musicPlaying ? "音乐播放中，点击打开播放器" : "打开音乐播放器");
        }
        var pop = document.getElementById("nav-music-popover");
        if (pop) pop.classList.toggle("is-playing", Boolean(heo_musicPlaying));
        var menuToggle = document.getElementById("menu-music-toggle");
        if (menuToggle) {
            menuToggle.innerHTML = heo_musicPlaying
                ? '<i class="heofont icon-pause-fill"></i><span>暂停音乐</span>'
                : '<i class="heofont icon-play-fill"></i><span>播放音乐</span>';
        }
        var consoleMusic = document.querySelector("#consoleMusic");
        if (consoleMusic) consoleMusic.classList.toggle("on", Boolean(heo_musicPlaying));
    },
    musicToggle: function() {
        var ap = heo.getActiveAPlayer();
        if (!ap) {
            acy.snackbarShow("音乐播放器加载中，请稍后再试", false, 2000);
            typeof rm !== "undefined" && rm.hideRightMenu();
            return;
        }
        if (ap.audio && ap.audio.paused) {
            heo.pauseOtherAPlayers(ap);
        }
        ap.toggle();
        heo_musicPlaying = Boolean(ap.audio && !ap.audio.paused);
        heo.syncMusicPlayIcon();
        heo.syncMusicMeta();
        typeof rm !== "undefined" && rm.hideRightMenu();
    },
    musicSkipBack: function() {
        var ap = heo.getActiveAPlayer();
        if (ap) {
            heo.pauseOtherAPlayers(ap);
            ap.skipBack();
            heo_musicPlaying = Boolean(ap.audio && !ap.audio.paused);
            heo.syncMusicPlayIcon();
            setTimeout(function() {
                heo_musicPlaying = Boolean(ap.audio && !ap.audio.paused);
                heo.syncMusicPlayIcon();
                heo.syncMusicMeta();
            }, 120);
        }
        typeof rm !== "undefined" && rm.hideRightMenu();
    },
    musicSkipForward: function() {
        var ap = heo.getActiveAPlayer();
        if (ap) {
            heo.pauseOtherAPlayers(ap);
            ap.skipForward();
            heo_musicPlaying = Boolean(ap.audio && !ap.audio.paused);
            heo.syncMusicPlayIcon();
            setTimeout(function() {
                heo_musicPlaying = Boolean(ap.audio && !ap.audio.paused);
                heo.syncMusicPlayIcon();
                heo.syncMusicMeta();
            }, 120);
        }
        typeof rm !== "undefined" && rm.hideRightMenu();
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
