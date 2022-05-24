"use strict";

var modal = require("./modal");

module.exports = function () {
    $(window).on("scroll", function () {
        var position = $(window).scrollTop();
        if (position > $(".header-banner").height()) {
            $("header").addClass("fixed");
        } else {
            $("header").removeClass("fixed");
        }
    });

    $(document).on("click", ".overlay-dialog-trigger", function (event) {
        event.preventDefault();
        if ($("body").find("#announcement-overlay").length !== 0) {
            $("#announcement-overlay").modal("show");
        } else {
            var contentUrl = $(this).closest(".global-overlay-content").data("url");
            if (typeof (contentUrl) != "undefined") {
                modal.open({
                    id: "announcement-overlay",
                    url: contentUrl
                });
            }
        }
    });
};
