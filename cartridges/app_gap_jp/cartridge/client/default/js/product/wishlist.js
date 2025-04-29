"use strict";

/**
 * @param {string} data - data returned from the server's ajax call
 * @param {Object} button - button that was clicked to add a product to the wishlist
 */
function displayMessage(data, button) {
    $.spinner().stop();
    var status;

    if (data.success) {
        status = "alert-success";
    } else {
        status = "alert-danger";
    }

    // To display the notification message
    if ($(".add-to-wishlist-messages").length === 0) {
        $("body").append(
            "<div class='add-to-wishlist-messages'></div>"
        );
    }

    if (data.msg) {
        $(".add-to-wishlist-messages")
            .append("<div class='add-to-wishlist-alert text-center " + status + "'>" + data.msg + "</div>");
    }  

    setTimeout(function () {
        $(".add-to-wishlist-messages").remove();
        button.removeAttr("disabled");
    }, 1500);
}

/**
 * To update the wishlist icon on the pdp page
 * @param {string} url - url for the ajax call
 * @param {Object} pid - product id 
 */
function updateWishlistIcon(url, className, pid) {
    $(className).find(".wishlist-add-icon").attr("hidden", true);
    $(className).find(".wishlist-remove-icon").removeAttr("hidden");
    $(className).find(".pdp-wishlist-add-remove").addClass("remove-from-wishlist");
    $(className).find(".pdp-wishlist-add-remove").removeClass("add-to-wish-list");
    var removeURL = url.replace("AddProduct", "RemoveProduct") + "?pid=" +pid;
    $(className).find(".pdp-wishlist-add-remove").attr("data-url", removeURL);
}

module.exports = {
    addToWishlist: function () {
        $("body").off("click", ".add-to-wish-list").on("click", ".add-to-wish-list", function (e) {
            e.preventDefault();
            var url = $(this).attr("data-href").split("?")[0];
            var isPDP = $(this).data("is-pdp");
            var pid;

            if (isPDP) {
                pid = $(".product-detail:not('.bundle-item')").data("pid");
            } else {
                pid = $(this).closest(".product").data("pid");
            }

            var button = $(this);
            var optionId = $(this).closest(".product-detail").find(".product-option").attr("data-option-id");
            var optionVal = $(this).closest(".product-detail").find(".options-select option:selected").attr("data-value-id");
            optionId = optionId || null;
            optionVal = optionVal || null;
            var tokenValue = $(".api-true.tracking-consent").attr("data-token");

            if (!url) {
                return;
            }

            $.spinner().start();
            $(this).attr("disabled", true);
            $.ajax({
                url: url,
                type: "post",
                dataType: "json",
                data: {
                    pid: pid,
                    optionId: optionId,
                    optionVal: optionVal,
                    csrf_token: tokenValue
                },
                success: function (data) {
                    displayMessage(data, button);
                    $(document).trigger("utag:addtofavorite", data);
                    var className = ".wishlist-button.product-id-" + data.pid;
                    updateWishlistIcon(url, className, data.pid);
                },
                error: function (err) {
                    if (err.responseJSON) {
                        window.location.href = err.responseJSON.redirectUrl;
                    }
                    displayMessage(err, button);
                }
            });
        });
    },
    // For Product Carousel wishlist icons
    updateWishlistIconCarousel: function () {
        if ($(".wishlist-items").length > 0) {
            $(".wishlist-button").find(".add-to-wish-list").attr("hidden", false);
            var items = $(".wishlist-items").data("wishlistItems");

            if (items.length > 0) {
                var wishlistItems = items.slice(1, -1).toString().split(",");
                wishlistItems.forEach(function (item) {
                    var pid = item.trim();
                    if ($(".wishlist-button.product-id-"+pid).length > 0) {
                        var url = $(".wishlist-button.product-id-"+pid).find(".add-to-wish-list").data("href");
                        if (url) {
                            var className = ".wishlist-button.product-id-" + pid;
                            updateWishlistIcon(url, className, pid);
                        }
                    }
                });
            }
        }
    }
};
