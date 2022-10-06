/**
 * 放大镜插件     v1.1.0
 * @mail cj_zheng1023@hotmail.com
 * @author AfterWin
 *
 *
 *
 * update log
 *
 * 2017.5.30    修改通过请求获取的图片获取不到高宽的问题   v.1.1.0
 *
 */
(function ($) {
    $.fn.jqZoom = function (options) {
        $(this).each (function (i, dom) {
            var me = $(dom);
            _initZoom(me, options.selectorWidth, options.selectorHeight);
            var imgUrl = options&&options.zoomImgUrl?options.zoomImgUrl:me.attr("src");
            _initViewer(me, imgUrl, options.viewerWidth, options.viewerHeight);
        });
    };

    /**
     * 初始化聚焦框
     * @param target     图片jquery对象
     * @param sWidth     聚焦区域宽度
     * @param sHeight    聚焦区域长度
     * @private
     */
    var _initZoom = function (target, sWidth, sHeight) {
        var $zoom = $("<div />").addClass("zoom-selector").width(sWidth).height(sHeight);
        target.after($zoom);
        target.closest(".zoom-box").on({
            mousemove: function (e) {
                var mouseX=e.pageX-$(this).offset().left;
                var mouseY=e.pageY-$(this).offset().top;
                var halfSWidth = sWidth/ 2, halfSHeight = sHeight/2;
                var tWidth = target.width();
                var tHeight = target.height();
                var offsetLeft = (target.closest(".zoom-box").outerWidth() - tWidth) / 2;
                var offsetTop = (target.closest(".zoom-box").outerHeight() - tHeight) / 2;

                var realX, realY;
                if (mouseX < halfSWidth) {
                    realX = 0;
                } else if (mouseX + halfSWidth > tWidth) {
                    realX = tWidth - sWidth;
                } else {
                    realX = mouseX - halfSWidth;
                }
                if (mouseY < halfSHeight) {
                    realY = 0;
                } else if (mouseY + halfSHeight > tHeight) {
                    realY = tHeight - sHeight;
                } else {
                    realY = mouseY - halfSHeight;
                }
                $zoom.css({
                    left: realX + offsetLeft,
                    top: realY + offsetTop
                });
                var viewerX = realX*($(".viewer-box>img").width() - $(".viewer-box").width())/(tWidth - sWidth);
                var viewerY = realY*($(".viewer-box>img").height() - $(".viewer-box").height())/(tHeight - sHeight);

                var viewerTop = 0;
                if ($(window).scrollTop() - $(".product-details-section").offset().top > 0) {
                    viewerTop = $(window).scrollTop() - $(".product-details-section").offset().top;
                }

                $(".viewer-box").css({
                    top: viewerTop
                });

                $(".viewer-box>img").css({
                    left: -viewerX,
                    top: -viewerY
                });
            },
            click: function () {
                $zoom.css("display", "block");
                $(".viewer-box img").attr("src", target.attr("ref"));
                $(".viewer-box").css("display", "block");
            },
            mouseleave: function () {
                $zoom.css("display", "none");
                $(".viewer-box").css("display", "none");
            }
        });

        $zoom.on("click", function (e) {
            $(this).closest(".zoom-box").trigger("mouseleave");
            $(this).hide();
            e.stopPropagation();
        });
    };
    /**
     *初始化放大区域
     * @param target       图片jquery对象
     * @param imgUrl      原始图片URL
     * @param vWidth      放大区域宽度
     * @param vHeight     放大区域长度
     * @private
     */
    var _initViewer = function (target, imgUrl, vWidth, vHeight) {
        var $viewer = $("<div />").addClass("viewer-box").width(vWidth).height(vHeight);
        _setOriginalSize(target, function (oWidth, oHeight) {
            var $img = $("<img src='"+imgUrl+"' />").width(oWidth).height(oHeight);
            $viewer.append($img);
            $(".zoom-viewer").empty().append($viewer);
        });
    };
    /**
     * 设置图片原始宽高
     * @param target       图片jquery对象
     * @param callback     通过回调函数设置原始宽高
     * @returns {{oWidth: Number, oHeight: Number}}
     * @private
     */
    var _setOriginalSize = function (target, callback) {
        var newImg = new Image();
        newImg.src = target.attr("src")+"?date="+new Date();
        $(newImg).on("load", function () {
            callback(newImg.width, newImg.height);
        });
    };

})($);
