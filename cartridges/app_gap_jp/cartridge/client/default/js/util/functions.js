"use strict";

var Promise = require("promise");

$.fn.isInViewport = function () {
    var elementTop = $(this).offset().top;
    var elementBottom = elementTop + $(this).outerHeight();

    var viewportTop = $(window).scrollTop();
    var viewportBottom = viewportTop + window.innerHeight;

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

$.onRendered = function (selector, callback) {
    var findElement = new Promise(function (resolve, reject) { // eslint-disable-line
        if (document.querySelector(selector)) {
            return resolve(document.querySelector(selector));
        }

        var observer = new MutationObserver(function (mutations) { // eslint-disable-line
            if (document.querySelector(selector)) {
                resolve(document.querySelector(selector));
                observer.disconnect();
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    });

    return findElement.then(callback);
};
