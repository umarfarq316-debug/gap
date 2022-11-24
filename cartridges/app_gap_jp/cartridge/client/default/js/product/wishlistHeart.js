"use strict";

/**
 * appends params to a url
 * @param {string} data - data returned from the server's ajax call
 * @param {Object} icon - icon that was clicked to add a product to the wishlist
 */
function displayMessageAndChangeIcon(data) {
    $.spinner().stop();
    var status;

    if (data.success) {
        status = "alert-success";
    } else {
        status = "alert-danger";
    }

    if ($(".add-to-wishlist-messages").length === 0) {
        $("body").append(
            "<div class='add-to-wishlist-messages'></div>"
        );
    }

    $(".add-to-wishlist-messages")
        .append("<div class='add-to-wishlist-alert text-center " + status + "'>" + data.msg + "</div>");

    setTimeout(function () {
        $(".add-to-wishlist-messages").remove();
    }, 1500);
}

/**
 * To update the wishlist icon on the plp page
 * @param {string} url - url for the ajax call
 * @param {Object} pid - product id
 */
function updateWishlistIcon(url, pid) {
    $(".wishlist-button.product-id-"+pid).find(".wishlist-add-icon").attr("hidden", true);
    $(".wishlist-button.product-id-"+pid).find(".wishlist-remove-icon").removeAttr("hidden");
    $(".wishlist-button.product-id-"+pid).find(".pdp-wishlist-add-remove").addClass("remove-from-wishlist");
    $(".wishlist-button.product-id-"+pid).find(".pdp-wishlist-add-remove").removeClass("add-to-wish-list");
    var removeURL = url.replace("AddProduct", "RemoveProduct") + "?pid=" +pid;
    $(".wishlist-button.product-id-"+pid).find(".pdp-wishlist-add-remove").attr("data-url", removeURL);
}

module.exports = {
    addToWishlist: function () {
        $("body").off("click", ".add-to-wish-list").on("click", ".add-to-wish-list", function (e) {
            e.preventDefault();
            var url = $(this).data("href").split("?")[0];
            var pid = $(this).closest(".product").data("pid");
            var optionId = $(this).closest(".product-detail").find(".product-option").attr("data-option-id");
            var optionVal = $(this).closest(".product-detail").find(".options-select option:selected").attr("data-value-id");
            optionId = optionId || null;
            optionVal = optionVal || null;
            if (!url || !pid) {
                return;
            }

            $.spinner().start();
            $.ajax({
                url: url,
                type: "post",
                dataType: "json",
                data: {
                    pid: pid,
                    optionId: optionId,
                    optionVal: optionVal
                },
                success: function (data) {
                    displayMessageAndChangeIcon(data);
                    updateWishlistIcon(url, pid);
                },
                error: function (err) {
                    displayMessageAndChangeIcon(err);
                }
            });
        });
    },
    // For PLP page wishlist icons
    updateWishlistIconPLP: function () {
        if ($(".wishlist-items").length > 0) {
            $(".wishlist-button").find(".add-to-wish-list").attr("hidden", false);
            var items = $(".wishlist-items").data("wishlistItems");

            if (items.length > 0) {
                var wishlistItems = items.slice(1, -1).toString().split(",");
                wishlistItems.forEach(function (item) {
                    var pid = item.trim();
                    if ($(".wishlist-button.product-id-"+pid).length > 0) {
                        var url = $(".wishlist-button.product-id-"+pid).find(".add-to-wish-list").data("href");
                        updateWishlistIcon(url, pid);
                    }
                });
            }
        }
    }
};
