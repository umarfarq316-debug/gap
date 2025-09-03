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

    if (data.msg) {
        $(".add-to-wishlist-messages")
            .append("<div class='add-to-wishlist-alert text-center " + status + "'>" + data.msg + "</div>");
    }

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

/**
     * Add a product to the wishlist data
     *
     * @param {int} pid The product ID
     */
function addProductToWishlistData(pid) {
    var wishListData = $(".wishlist-items").data("wishlistItems") || [];
    var productID = pid.toString();

    if (wishListData.indexOf(productID) === -1) {
        wishListData.push(productID);
    }
    
    $(".wishlist-items").data("wishlistItems", wishListData);
}

module.exports = {
    addToWishlist: function () {
        $("body").off("click", ".add-to-wish-list").on("click", ".add-to-wish-list", function (e) {
            e.preventDefault();
            var url = $(this).data("href");
            var pid = $(this).closest(".product").attr("data-pid");
            var optionId = $(this).closest(".product-detail").find(".product-option").attr("data-option-id");
            var optionVal = $(this).closest(".product-detail").find(".options-select option:selected").attr("data-value-id");
            optionId = optionId || null;
            optionVal = optionVal || null;
            var tokenValue = $(".api-true.tracking-consent").attr("data-token");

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
                    optionVal: optionVal,
                    csrf_token: tokenValue
                },
                success: function (data) {
                    if (data.redirectUrl && $(".quick-view-wishlist").length > 0) {
                        window.location.href = data.redirectUrl;
                    }
                    displayMessageAndChangeIcon(data);
                    updateWishlistIcon(url, pid);
                    addProductToWishlistData(pid);       
                    $(document).trigger("utag:addtofavorite", data);          
                },
                error: function (err) {
                    if (err.responseJSON) {
                        window.location.href = err.responseJSON.redirectUrl;
                    }
                    displayMessageAndChangeIcon(err);
                }
            });
        });
    },

    addToWishlistTwo: function () {
        $("body").off("click", ".add-to-wish-listTwo").on("click", ".add-to-wish-listTwo", function (e) {
            e.preventDefault();
            var url = $(this).data("href");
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
                    if (data.redirectUrl && $(".quick-view-wishlist").length > 0) {
                        window.location.href = data.redirectUrl;
                    }    
                },
                error: function (err) {
                    displayMessageAndChangeIcon(err);
                }
            });
        });
    },
    // For PLP page wishlist icons
    updateWishlistIconPLP: function () {
        $(document).on("refresh:wishlistIcon", function () {
            if ($(".wishlist-items").length > 0) {
                $(".wishlist-button").find(".add-to-wish-list").attr("hidden", false);
                var items = $(".wishlist-items").data("wishlistItems");
    
                if (items.length > 0) {
                    items.forEach(function (item) {
                        var pid = item.trim();
                        if ($(".wishlist-button.product-id-"+pid).length > 0) {
                            var url = $(".wishlist-button.product-id-"+pid).find(".add-to-wish-list").attr("data-href");
                            if (url !== undefined) {
                                updateWishlistIcon(url, pid);
                            }                            
                        }
                    });
                }
            }
        });

        $(document).trigger("refresh:wishlistIcon");
    }
};
