// 初始化函数
let rm = {};

//禁止图片拖拽
rm.stopdragimg = $("img");
rm.stopdragimg.on("dragstart", function () { return false; });

// 显示菜单
rm.showRightMenu = function (isTrue, x = 0, y = 0) {
  let $rightMenu = $('#rightMenu');
  $rightMenu.css('top', x + 'px').css('left', y + 'px');
  if (isTrue) {
    $rightMenu.show();
    stopMaskScroll()
  } else {
    $rightMenu.hide();
  }
}

// 隐藏菜单
rm.hideRightMenu = function () {
  rm.showRightMenu(false);
  $('#rightmenu-mask').attr('style', 'display: none');
}

// 尺寸
let rmWidth = $('#rightMenu').width();
let rmHeight = $('#rightMenu').height();

// 重新定义尺寸
rm.reloadrmSize = function () {
  rmWidth = $('#rightMenu').width();
  rmHeight = $('#rightMenu').height();
}

// 获取点击的href
let domhref = '';
let domImgSrc = '';
let globalEvent = null;

// 保持浏览器原生右键菜单体验（不劫持用户右键），保留 rm API 避免旧脚本报错
// window.oncontextmenu intentionally left native.

// 下载图片状态
rm.downloadimging = false;

// 复制图片到剪贴板
rm.writeClipImg = function (imgsrc) {
  const isLocalhost = (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
  const lazyTime = isLocalhost ? 0 : 10000;
  console.log('按下复制');
  rm.hideRightMenu();
  acy.snackbarShow('正在下载中，请稍后', false, lazyTime)
  if (rm.downloadimging == false) {
    rm.downloadimging = true;
    setTimeout(function () {
      copyImage(imgsrc);
      acy.snackbarShow('复制成功！图片已添加盲水印，请遵守版权协议');
      rm.downloadimging = false;
    }, lazyTime)
  }
}

function imageToBlob(imageURL) {
  const img = new Image;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  img.crossOrigin = "";
  img.src = imageURL;
  return new Promise(resolve => {
    img.onload = function () {
      c.width = this.naturalWidth;
      c.height = this.naturalHeight;
      ctx.drawImage(this, 0, 0);
      c.toBlob((blob) => {
        // here the image is a blob
        resolve(blob)
      }, "image/png", 0.75);
    };
  })
}

async function copyImage(imageURL) {
  const blob = await imageToBlob(imageURL)
  const item = new ClipboardItem({ "image/png": blob });
  navigator.clipboard.write([item]);
}

rm.switchDarkMode = function () {
  navFn.switchDarkMode();
  rm.hideRightMenu();
  heo.darkModeStatus();
}

rm.copyUrl = function (id) {
  $("body").after("<input id='copyVal'></input>");
  var text = id;
  var input = document.getElementById("copyVal");
  input.value = text;
  input.select();
  input.setSelectionRange(0, input.value.length);
  document.execCommand("copy");
  $("#copyVal").remove();
}

function stopMaskScroll() {
  const mask = document.getElementById("rightmenu-mask");
  if (mask && !mask.dataset.wheelBound) {
    mask.dataset.wheelBound = "1";
    mask.addEventListener("wheel", function () {
      rm.hideRightMenu();
    }, { passive: true });
  }
  const menu = document.getElementById("rightMenu");
  if (menu && !menu.dataset.wheelBound) {
    menu.dataset.wheelBound = "1";
    menu.addEventListener("wheel", function () {
      rm.hideRightMenu();
    }, { passive: true });
  }
}

rm.rightmenuCopyText = function (txt) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(txt);
  }
  rm.hideRightMenu();
}

rm.copyPageUrl = function () {
  var url = window.location.href;
  rm.copyUrl(url);
  acy.snackbarShow('复制本页链接地址成功', false, 2000);
  rm.hideRightMenu();
}

rm.sharePage = function () {
  var content = window.location.href;
  rm.copyUrl(content);
  acy.snackbarShow('复制本页链接地址成功', false, 2000);
  rm.hideRightMenu();
}

// 复制当前选中文本
var selectTextNow = '';
document.onmouseup = document.ondblclick = selceText;
function selceText() {
  var txt;
  if (document.selection) {
    txt = document.selection.createRange().text;
  } else {
    txt = window.getSelection() + '';
  }
  if (txt) {
    selectTextNow = txt;
    // console.log(selectTextNow);
  } else {
    selectTextNow = '';
  }
}

// 读取剪切板
rm.readClipboard = function () {
  if (navigator.clipboard) {
    navigator.clipboard.readText().then(clipText => rm.insertAtCaret(globalEvent.target, clipText));
  }
}

// 粘贴文本到焦点
rm.insertAtCaret = function (elemt, value) {
  const startPos = elemt.selectionStart,
    endPos = elemt.selectionEnd;
  if (document.selection) {
    elemt.focus();
    var sel = document.selection.createRange();
    sel.text = value;
    elemt.focus();
  } else {
    if (startPos || startPos == '0') {
      var scrollTop = elemt.scrollTop;
      elemt.value = elemt.value.substring(0, startPos) + value + elemt.value.substring(endPos, elemt.value.length);
      elemt.focus();
      elemt.selectionStart = startPos + value.length;
      elemt.selectionEnd = startPos + value.length;
      elemt.scrollTop = scrollTop;
    } else {
      elemt.value += value;
      elemt.focus();
    }
  }
}

//粘贴文本
rm.pasteText = function () {
  const result = rm.readClipboard() || '';
  rm.hideRightMenu();
}

//引用到评论
rm.rightMenuCommentText = function (txt) {
  rm.hideRightMenu();
  var input = document.getElementsByClassName('el-textarea__inner')[0];
  let evt = document.createEvent('HTMLEvents');
  evt.initEvent('input', true, true);
  let inputValue = replaceAll(txt, '\n', '\n> ')
  input.value = '> ' + inputValue + '\n\n';
  input.dispatchEvent(evt);
  var domTop = document.querySelector("#post-comment").offsetTop;
  window.scrollTo(0, domTop - 80);
  input.focus();
  input.setSelectionRange(-1, -1);
  if (document.getElementById("comment-tips")) {
    document.getElementById("comment-tips").classList.add("show");
  }
}

//替换所有内容
function replaceAll(string, search, replace) {
  return string.split(search).join(replace);
}

// 百度搜索
rm.searchBaidu = function () {
  acy.snackbarShow('即将跳转到百度搜索', false, 2000);
  setTimeout(function () {
    window.open('https://www.baidu.com/s?wd=' + selectTextNow);
  }, "2000");
  rm.hideRightMenu();
}

//分享链接
rm.copyLink = function () {
  rm.rightmenuCopyText(domhref);
  acy.snackbarShow('已复制链接地址');
}

function addRightMenuClickEvent() {
  // 添加点击事件
  $('#menu-backward').on('click', function () { window.history.back(); rm.hideRightMenu(); });
  $('#menu-forward').on('click', function () { window.history.forward(); rm.hideRightMenu(); });
  $('#menu-refresh').on('click', function () { window.location.reload(); });
  $('#menu-top').on('click', function () { acy.scrollToDest(0, 500); rm.hideRightMenu(); });
  $('.menu-link').on('click', rm.hideRightMenu);

  $("#menu-darkmode").prop("onclick", null).off("click");
  $('#menu-darkmode').on('click', rm.switchDarkMode);

  $('#menu-home').on('click', function () { window.location.href = window.location.origin; });
  $('#menu-randomPost').on('click', function () { toRandomPost() });

  $("#menu-commentBarrage").prop("onclick", null).off("click");
  $('#menu-commentBarrage').on('click', heo.switchCommentBarrage);

  $('#rightmenu-mask').on('click', rm.hideRightMenu);
  $('#rightmenu-mask').contextmenu(function () {
    rm.hideRightMenu();
    return false;
  });
  $('#menu-translate').on('click', function () {
    rm.hideRightMenu();
    translateInitialization();
  });
  $('#menu-copy').on('click', rm.copyPageUrl);
  $('#menu-pastetext').on('click', rm.pasteText);
  $('#menu-copytext').on('click', function () { rm.rightmenuCopyText(selectTextNow); acy.snackbarShow('复制成功，复制和转载请标注本文地址'); });
  $('#menu-commenttext').on('click', function () { rm.rightMenuCommentText(selectTextNow); });
  $('#menu-newwindow').on('click', function () { window.open(domhref); rm.hideRightMenu(); });
  $('#menu-copylink').on('click', rm.copyLink);
  $('#menu-downloadimg').on('click', function () { heo.downloadImage(domImgSrc, 'zhheo'); });
  $('#menu-copyimg').on('click', function () { rm.writeClipImg(domImgSrc); });
  $('#menu-searchBaidu').on('click', rm.searchBaidu);
  //音乐
  $('#menu-music-toggle').on('click', heo.musicToggle);
  $('#menu-music-back').on('click', heo.musicSkipBack);
  $('#menu-music-forward').on('click', heo.musicSkipForward);
  $('#menu-music-copyMusicName').on('click', function () { rm.rightmenuCopyText(heo.musicGetName()); acy.snackbarShow('复制歌曲名称成功', false, 3000); });
}