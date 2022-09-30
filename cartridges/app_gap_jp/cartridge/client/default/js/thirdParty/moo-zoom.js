/* 
 * To change this template, choose Tools | Templates
 * and open the template in the editor.
 */
(function ($) {
    $.extend($.fn, {
        mooZoom: function (options) {
            var self = this;
            return this.each(function () {
                $(this).parent().css("position", "relative");
                $(this).mouseenter(function () {
                    self.onMouseEnter(this, options);
                });
            });
        },
        onMouseEnter: function (el, options) {
            this._top = $(el).offset().top;
            this._left = $(el).offset().left;
            this._relTop = $(el).position().top;
            this._relLeft = $(el).position().left;
            var defaults = {
                zoom: {
                    width: 100,
                    height: 100,
                    zIndex: 600
                },
                overlay: {
                    opacity: 0.65,
                    zIndex: 500,
                    backgroundColor: "#ffffff",
                    fade: false
                },
                detail: {
                    opacity: 1,
                    zIndex: 600,
                    margin: {
                        top: 0,
                        left: 0
                    },
                    fade: false 
                },
                animationDuration: 1000
            };
            this.options =  $.extend(true, {}, defaults, options);
            var ref = $(el).attr("ref");
            if (typeof ref == "undefined" && ref == false) {
                return;
            }
            // read big image
            this.bigImage = new Image();
            this.bigImage.src = ref;
            // read preview image
            this.image = new Image();
            this.image.src = $(el).attr("src");
            var self = this;
            this.bigImage.onload = function () {
                self.factor = self.bigImage.width / el.width;

                $(window).unbind("mousemove");
                $(".mooZoom-overlay").remove();
                $(".mooZoom-detail").remove();
                $(".mooZoom-big-detail").remove();
                $("<div class='mooZoom-overlay'></div>").appendTo("body");
                $(".mooZoom-overlay").css({
                    position: "absolute",
                    top: self._top + "px",
                    left: self._left + "px",
                    width: $(el).width(),
                    height: $(el).height(),
                    backgroundColor: self.options.overlay.backgroundColor,
                    opacity: 0,
                    zIndex: self.options.overlay.zIndex
                });
                if (self.options.overlay.fade) {
                    $(".mooZoom-overlay").animate({opacity: self.options.overlay.opacity}, self.options.animationDuration);
                } else {
                    $(".mooZoom-overlay").css({
                        opacity: self.options.overlay.opacity
                    });
                }

                $(window).mousemove(function (e) {
                    if ($(e.target).hasClass("mooZoom-overlay") 
                        || $(e.target).hasClass("mooZoom-detail")
                        || $(e.target).hasClass("imgZoom")
                        || $(e.target).hasClass("svg-icon")) {
                        self.onMouseMove(e, el);
                    } else {
                        $(".mooZoom-overlay").remove();
                        $(".mooZoom-detail").remove();
                        $(".mooZoom-big-detail").remove();
                        $(window).unbind("mousemove");
                    }
                });

                self.onMouseMove(new Event("mousemove"), el);
            };
        },
        onMouseMove: function (e, el) {
            var overlay = $(".mooZoom-detail");
            var detail = $(".mooZoom-big-detail");
            if ($(overlay).length === 0) {
                $("<div class='mooZoom-detail'></div>").appendTo("body");
                overlay = $(".mooZoom-detail");
            }

            if ($(detail).length === 0) {
                $("<div class='mooZoom-big-detail zoomed-image'></div>").appendTo($(el).closest(".pdp-main-carousel, .product-image"));
                $(".mooZoom-big-detail").css({
                    position: "absolute",
                    top: (parseInt(this._relTop, 10) + parseInt(this.options.detail.margin.top, 10)) + "px",
                    left: (parseInt($(el).outerWidth(true), 10) + parseInt(this.options.detail.margin.left, 10)) + "px",
                    width: "518px", //(this.options.zoom.width * this.factor) + "px",
                    height: "873px", //(this.options.zoom.height * this.factor) + "px",
                    zIndex: this.options.detail.zIndex,
                    opacity: 0,
                    backgroundImage: "url(" + $(el).attr("ref") + ")",
                    "background-repeat": "no-repeat"
                });

                if (this.options.detail.fade) {
                    $(".mooZoom-big-detail").animate({opacity: this.options.detail.opacity}, this.options.animationDuration);
                } else {
                    $(".mooZoom-big-detail").css({
                        opacity: this.options.detail.opacity
                    });
                }
            }

            var top = this.topPosition(e, el, this.options.zoom.height);
            var left = this.leftPosition(e, el, this.options.zoom.width);
            var pos = "-" + left.bg + "px -" + top.bg + "px";

            var posBig = "-" + (left.bg * this.factor) + "px -" + (top.bg * this.factor) + "px";
            $(detail).css("background-position", posBig);
            $(overlay).css({
                position: "absolute",
                top: top.top ? top.top : $(el).offset().top,
                left: left.left ? left.left : $(el).offset().left,
                width: this.options.zoom.width + "px",
                height: this.options.zoom.height + "px",
                zIndex: this.options.zoom.zIndex,
                backgroundImage: "url(" + $(el).attr("ref") + "?q=h&w=" + el.width + ")",
                backgroundColor: "rgba(0, 0, 0, 0.02)",
                border: "1px solid #fff",
                display: "flex",
                "align-items": "center",
                "justify-content": "center",
                "cursor": "zoom-out"
            });
            $(overlay).css("background-position", pos);
        },
        topPosition: function (e, el, height) {
            var pos = {top: (e.pageY - (height / 2)), bg: (e.pageY - this._top - (height / 2))};
            if (pos.top <= this._top) {
                pos.top = this._top;
                pos.bg = 0;
            } else if (pos.top >= this._top + ($(el).height() - height)) {
                pos.top = this._top + ($(el).height() - height);
                pos.bg = ($(el).height() - height);
            }
            return pos;
        },
        leftPosition: function (e, el, width) {
            var pos = {left: (e.pageX - (width / 2)), bg: (e.pageX - this._left - (width / 2))};
            if (pos.left <= this._left) {
                pos.left = this._left;
                pos.bg = 0;
            } else if (pos.left >= this._left + ($(el).width() - width)) {
                pos.left = this._left + ($(el).width() - width);
                pos.bg = ($(el).width() - width);
            }
            return pos;
        }
    });
})($);
