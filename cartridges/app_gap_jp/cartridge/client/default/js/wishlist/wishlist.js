"use strict";

var base = require("wishlist/wishlist/wishlist");
var output = Object.assign({}, base);

output.removeFromWishlist = function () {
    $("body").on("click", ".remove-from-wishlist", function (e) {
        e.preventDefault();
        var url = $(this).attr("data-url");
        var elMyAccount = $(".account-wishlist-item").length;
        var pid = $(this).closest(".product").attr("data-pid");
        var isPDP = $(this).data("isPdp");

        // If user is in my account page, call removeWishlistAccount() end point, re-render wishlist cards
        if (elMyAccount > 0) {
            $(".wishlist-account-card").spinner().start();
            $.ajax({
                url: url,
                type: "get",
                dataType: "html",
                data: {},
                success: function (html) {
                    $(".wishlist-account-card>.card").remove();
                    $(".wishlist-account-card").append(html);
                    $(".wishlist-account-card").spinner().stop();
                },
                error: function () {
                    var $elToAppend = $(".wishlist-account-card");
                    $elToAppend.spinner().stop();
                    var msg = $elToAppend.data("error-msg");
                    displayErrorMessage($elToAppend, msg);
                }
            });
        // else user is in wishlist landing page, call removeProduct() end point, then remove this card
        } else {
            $.spinner().start();
            $.ajax({
                url: url,
                type: "get",
                dataType: "json",
                data: {},
                success: function (data) {
                    var pageNumber = $(".wishlistItemCardsData").data("page-number") - 1;
                    renderNewPageOfItems(pageNumber, false);
                    var className;
                    if (isPDP) {
                        className = ".wishlist-button";
                        updateWishlistIcon(url, className);
                    } else {
                        className = ".wishlist-button.product-id-" + pid;
                        updateWishlistIcon(url, className);
                        removeItemFromWishListData(pid);
                    }
                    $(document).trigger("utag:removefromfavorite", data);
                },
                error: function () {
                    $.spinner().stop();
                    var $elToAppendWL = $(".wishlistItemCards");
                    var msg = $elToAppendWL.data("error-msg");
                    displayErrorMessage($elToAppendWL, msg);
                }
            });
        }
    });
};

function updateWishlistIcon(url, className) {
    $(className).find(".pdp-wishlist-add-remove").removeClass("remove-from-wishlist");
    $(className).find(".pdp-wishlist-add-remove").addClass("add-to-wish-list");
    var addURL = url.replace("RemoveProduct", "AddProduct");
    $(className).find(".pdp-wishlist-add-remove").attr("data-href", addURL);
    $(className).find(".wishlist-remove-icon").attr("hidden", true);
    $(className).find(".wishlist-add-icon").removeAttr("hidden");
}

function renderNewPageOfItems(pageNumber, spinner, focusElementSelector) {
    var publicView = $(".wishlistItemCardsData").data("public-view");
    var listUUID = $(".wishlistItemCardsData").data("uuid");
    var url = $(".wishlistItemCardsData").data("href");

    if (spinner) {
        $.spinner().start();
    }

    var scrollPosition = document.documentElement.scrollTop;
    var newPageNumber = pageNumber + 1 ;

    $.ajax({
        url: url,
        method: "get",
        data: {
            pageNumber: newPageNumber,
            publicView: publicView,
            id: listUUID
        }
    }).done(function (data) {
        $(".wishlistItemCards").empty();
        $("body .wishlistItemCards").append(data);

        if (focusElementSelector) {
            $(focusElementSelector).focus();
        } else {
            document.documentElement.scrollTop = scrollPosition;
        }

        $("body").trigger("product:afterRemoveFromWishlist", data);
    }).fail(function () {
        $(".more-wl-items").remove();
    });
    $.spinner().stop();
}

function displayErrorMessage($elementAppendTo, msg) {
    if ($(".remove-from-wishlist-messages").length === 0) {
        $elementAppendTo.append(
            "<div class='remove-from-wishlist-messages '></div>"
        );
    }

    $(".remove-from-wishlist-messages")
        .append("<div class='remove-from-wishlist-alert text-center alert-danger'>" + msg + "</div>");

    setTimeout(function () {
        $(".remove-from-wishlist-messages").remove();
    }, 1000);
}

/**
     * Remove an item from the wishlist data
     * @param {string} pid - The product ID to remove
     */
function removeItemFromWishListData(pid) {
    var wishListData = $(".wishlist-items").data("wishlistItems") || [];
    
    var newWishList = wishListData.filter(function (item) {
        return item !== pid.toString();
    });
    
    $(".wishlist-items").data("wishlistItems", newWishList);
}

function viewWishList(wishListObjData) {
    wishListObjData.forEach(function (item) {
        $(document).trigger("utag:viewfavorite", item);
    });
}

var wishListObj = document.querySelector(".wishListObj");
if (wishListObj && wishListObj.value) {
    var viewWishListObj = JSON.parse(wishListObj.value);
    viewWishList(viewWishListObj);
}

module.exports = output;
