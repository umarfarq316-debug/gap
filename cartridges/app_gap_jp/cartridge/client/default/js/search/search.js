"use strict";

var search = require("base/search/search");

/**
 * Update DOM elements with Ajax results
 *
 * @param {Object} $results - jQuery DOM element
 * @param {string} selector - DOM element to look up in the $results
 * @return {undefined}
 */
function updateDom($results, selector) {
    var $updates = $results.find(selector);
    $(selector).empty().html($updates.html());
}

/**
 * Keep refinement panes expanded/collapsed after Ajax refresh
 *
 * @param {Object} $results - jQuery DOM element
 * @return {undefined}
 */
function handleRefinements($results) {
    $(".refinement.active").each(function () {
        $(this).removeClass("active");
        var activeDiv = $results.find("." + $(this)[0].className.replace(/ /g, "."));
        activeDiv.addClass("active");
        activeDiv.find("button.title").attr("aria-expanded", "true");
        activeDiv.find(".content.value").addClass("show");
    });

    updateDom($results, ".refinements");
}

/**
 * Parse Ajax results and updated select DOM elements
 *
 * @param {string} response - Ajax response HTML code
 * @return {undefined}
 */
function parseResults(response) {
    var $results = $(response);
    var specialHandlers = {
        ".refinements": handleRefinements
    };

    // Update DOM elements that do not require special handling
    [
        ".grid-header",
        ".applied-filters-chips",
        ".header-bar",
        ".header.page-title",
        ".product-grid",
        ".show-more",
        ".matching-result-count"
    ].forEach(function (selector) {
        updateDom($results, selector);
    });

    Object.keys(specialHandlers).forEach(function (selector) {
        specialHandlers[selector]($results);
    });
}

/**
 * Re-renders the reset link button based on the selected url
 *
 * @param {String} selectedUrl - Selected filter url
 */
function showOrHideResetLink(selectedUrl) {
    var $resetButton = $(".refinement-bar button.reset");
    var selectedQueryParams = selectedUrl.split("?")[1];
    var resetLink = $resetButton.data("href");

    $.ajax({
        url: $resetButton.data("reset") + "?" + selectedQueryParams,
        data: {
            resetUrl: resetLink,
        },
        method: "GET",
        success: function (res) {
            //Updates the DOM with new reset button content
            var newButton = $(res).filter(".clear-filters").html();
            $(".refinement-bar .clear-filters").empty().html(newButton);

            //sets the original reset link url to the reset button
            $(".refinement-bar button.reset").data("href", resetLink);
        }
    });
}

/**
 * Renders the new products grid content based on the refinement/filter selection
 *
 * @param {Object} jQuery this object/target element
 * @param {Event} event
 */
function updateProductGrids($this, event) {
    event.preventDefault();
    event.stopPropagation();

    $.spinner().start();
    $this.trigger("search:filter", event);
    var attributeId = "#" + $this.find("span").last().attr("id");
    var $url = $this.data("href");

    $.ajax({
        url: $url,
        data: {
            page: $(".grid-footer").data("page-number"),
            selectedUrl: $url
        },
        method: "GET",
        success: function (response) {
            showOrHideResetLink($url);
            parseResults(response);
            $.spinner().stop();
            $(attributeId).parent("button").focus();
        },
        error: function () {
            $.spinner().stop();
            $(attributeId).parent("button").focus();
        }
    });
}

Object.assign(search, {
    filter: function () {
        // Display refinements bar when Menu icon clicked
        $(".container").on("click", "button.filter-results", function () {
            var appliedFiltersChips = $(".applied-filters-container");
            if (appliedFiltersChips.length) {
                $(".refinement-bar .clear-filters").before(appliedFiltersChips.html());
                appliedFiltersChips.remove();
            }
            $(".refinement-bar, .modal-background").show();
            $(".refinement-bar").siblings().attr("aria-hidden", true);
            $(".refinement-bar").closest(".row").siblings().attr("aria-hidden", true);
            $(".refinement-bar").closest(".tab-pane.active").siblings().attr("aria-hidden", true);
            $(".refinement-bar").closest(".container.search-results").siblings().attr("aria-hidden", true);
            $(".refinement-bar .close").focus();
        });
    },
    applyFilter: function () {
        // Handle refinement value selection and reset click
        $(".container")
            .on("click",
                ".refinements li button, .refinement-bar button.reset, .filter-value button, .swatch-filter button, .selected-refinement",
                function (e) {
                    return updateProductGrids($(this), e);
                })
            .on("change",
                ".refinements [type=\"checkbox\"], .refinements [type=\"radio\"]",
                function (e) {
                    return updateProductGrids($(this), e);
                });
    }
});

module.exports = search;
