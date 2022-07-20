"use strict";

$.fn.isInViewport = function () {
    var elementTop = $(this).offset().top;
    var elementBottom = elementTop + $(this).outerHeight();

    var viewportTop = $(window).scrollTop();
    var viewportBottom = viewportTop + $(window).height();

    return (elementBottom > viewportTop && elementTop < viewportBottom);
};

$.fn.setCursorPosition = function (pos) {
    this.each(function (index, thisElement) { // eslint-disable-line

        if (thisElement.setSelectionRange) {
            thisElement.focus();
            thisElement.setSelectionRange(pos, pos);
        } else if (thisElement.createTextRange) {
            var range = thisElement.createTextRange();
            range.collapse(true);
            range.moveEnd("character", pos);
            range.moveStart("character", pos);
            range.select();
        }
    });

    return this;
};
