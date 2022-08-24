"use strict";

function closeTooltip() {
    var $tooltip = $(".tooltip");
    var $closeBtn = $tooltip.find(".svg-icon-close");

    $closeBtn.on("click", function () {
        $tooltip.addClass("d-none");
        $(this).blur();
    });
}

function toolTipOpen() {
    var $tooltipBtn = $(".info-icon");

    $tooltipBtn.on("mouseenter focusin", function () {
        $(this).find(".tooltip").removeClass("d-none");
    });

    $tooltipBtn.on("mouseleave focusout", function () {
        $(this).find(".tooltip").addClass("d-none");
        $(".info-icon:focus").blur();
    });

    $tooltipBtn.on("touchstart", function () {
        $(this).find(".tooltip").toggleClass("d-none");
    });

    closeTooltip();
}

module.exports = {
    tooltipFunctionality: toolTipOpen
};
