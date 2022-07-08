"use strict";

function closeTooltip() {
    var $tooltip = $(".tooltip");
    var $closeBtn = $tooltip.find(".svg-icon-close");

    $closeBtn.on("click", function () {
        $tooltip.addClass("d-none");
    });
}

module.exports = function () {
    $(".info-icon").on("mouseenter focusin", function () {
        $(this).find(".tooltip").removeClass("d-none");
    });

    $(".info-icon").on("mouseleave focusout", function () {
        $(this).find(".tooltip").addClass("d-none");
    });

    $(".info-icon").on("touchstart", function () {
        $(this).find(".tooltip").toggleClass("d-none");
    });

    closeTooltip();
};
