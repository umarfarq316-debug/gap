"use strict";

var util = require("../utils");
var sizechartNowShowing = {};
var selectors = {
    container : ".size-guide",
    link : ".fit-information__title--link",
    departmentsDropdown : ".size-guide__filter-select-departments",
    categoriesDropdown : ".size-guide__filter-select-categories",
    content : ".size-guide__content",
    sizeCharts : ".size-guide__chart-tab",
    overlay : ".dialog-overlay:first",
    sizeguideDialog : ".size-guide__dialog",
    dialogTitleText : ".dialog-title-text",
    dialogContainer : "#dialog-container"
};

function initializeEvents() {
    $(document).on("change", ".sizechartDropdown", function (e) {
        e.preventDefault();
        var division = $(".currentDivision").attr("data-currentdivision");
        var category = $("[data-parent=\"" +division+ "\"]").find(".currentCategory.active").attr("data-currentcategory");
        var obj = new Object();
        obj.category  = category;
        obj.division = division;
        var sizeGuideJson= JSON.stringify(obj);
        var updatedsizeguideLink = $("#size_chart_content").data("updatedsizeguide");

        $.ajax({
            url: util.appendParamToURL(updatedsizeguideLink, "sizeGuideJson", sizeGuideJson, "format", "ajax"),
            success: function (result) {
                var sgDialogContainer = $("#size_chart_data_wrap");
                sgDialogContainer.html(result);
                bindDialogEvents();
            }
        });
    });
}

function bindDialogEvents() {
    $(document).on("click.sizeguide", ".dialog-overlay, .ui-dialog-titlebar-close", function (e) {
        if (!$(e.target).closest(".size-guide__dialog").length || $(e.target).closest(".ui-dialog-titlebar-close").length) {
            //close dialog code here
            $("body").removeClass("overlay-open");
            $(selectors.overlay).hide();
            $(selectors.sizeguideDialog).hide();
        }
    });
}

function wcdShowSizeChart(div, cat) {
    // hide all category selects and dropdowns
    $(".categorySelect").removeClass("active");
    // set current division
    var curDiv = $("option[data-division=\"" + div + "\"]");
    var curDataDivName = curDiv.data("division");
    $(".currentDivision").attr("data-currentdivision", curDataDivName);
    // show division options
    $(".size_chart_select_wrap[data-parent=\"" + div + "\"]").addClass("active");

    // set current category
    $(".size_chart_select_wrap[data-parent=\"" + div + "\"] option").removeAttr("Selected");
    var curCat = $(".size_chart_select_wrap[data-parent=\"" + div + "\"] option[data-category=\"" + cat + "\"]");
    $(curCat).prop("selected", true);
    var curDataCatName = curCat.data("category");
    var catDropdown = $(".size_chart_select_wrap[data-parent=\"" + div + "\"] .currentCategory");
    $(catDropdown).attr("data-currentcategory", curDataCatName);
    $(catDropdown).addClass("active");
    sizechartNowShowing = {
        "division": div,
        "category": cat
    };
}

$("body").on("change", ".divisionDropdown", function () {
    // show child category dropdown
    var divData = $(this).find(":selected").data("division");
    var firstCat = $(".size_chart_select_wrap[data-parent=\"" + divData + "\"] option")[0];
    var firstCatData = $(firstCat).data("category");
    wcdShowSizeChart(divData, firstCatData);
});

$("body").on("change", ".categoryDropdown", function () {
    // show child category dropdown
    var parentData = sizechartNowShowing.division || $(".divisionDropdown").val();
    var catData = $(this).find(":selected").data("category");
    wcdShowSizeChart(parentData, catData);
});

function sizeChart() {
    $(".size-chart a").on("click", function (e) {
        e.preventDefault();

        $(document).trigger("utag:sizeChart");

        var url = $(this).attr("href");
        var $prodSizeChart = $(this).closest(".size-chart").find(".size-chart-collapsible");
        $prodSizeChart = $prodSizeChart.length ? $prodSizeChart : $(".size-chart-collapsible");

        $.ajax({
            url: url,
            type: "get",
            dataType: "json",
            success: function (data) {
                $prodSizeChart.empty().append(data.content);
            }
        });

        $prodSizeChart.addClass("active");

        $("body").on("hidden.bs.modal", "#productSizeModal, #productDetailSizeModal", function () {
            $prodSizeChart.removeClass("active");
        });
    });

    var $sizeChart = $(".size-chart-collapsible");
    $("body").on("click touchstart", function (e) {
        if ($(".size-chart").has(e.target).length <= 0) {
            $sizeChart.removeClass("active");
        }
    });
}
/**
 * @description Handles the size guide popup
 **/
module.exports = function () {
    initializeEvents();
    wcdShowSizeChart();
    sizeChart();
};
