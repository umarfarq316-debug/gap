"use strict";


var $container = $("#recommendations-container");

var recommender = $container.data("recommender");
var recommendationUrl = $container.data("recommendation-url");
var tileUrl = $container.data("tile-url");

if (recommendationUrl == undefined || tileUrl == undefined) {
    //skip if no recommender is set
} else {
    // Fetch recommendations
    $.ajax({
        url: recommendationUrl,
        method: "GET",
        data: { recommender: recommender },
        success: function (data) {
            if (data.recommendations && !data.recommendations.error) {
                $.each(data.recommendations.recs, function (index, rec) {
                    // Fetch and append product tile for each recommendation
                    $.ajax({
                        url: tileUrl,
                        method: "GET",
                        data: { pid: rec.id },
                        success: function (html) {
                            $container.append(html);
                            setTimeout(function () {
                                glideSlider();
                            }, 2000);
                        },
                        error: function () {
                            console.error("Error fetching product tile");
                        }
                    });
                });
            }
        },
        error: function () {
            console.error("Error fetching recommendations");
        }
    });
}


function glideSlider() {
    $(".new-recomm-slider").each(function () {
        $(this).find("script").remove();
        var slideContainer = $(this).closest(".product-carousel");
        $(this).not(".slick-initialized").slick({
            infinite: false,
            mobileFirst: true,
            dots: slideContainer.data("dots") != undefined,
            arrows: true,
            slidesToShow: slideContainer.data("sm-slides") ? slideContainer.data("sm-slides") : 2.5,
            responsive: [
                {
                    breakpoint: 1024,
                    settings: {
                        slidesToShow: slideContainer.data("lg-slides") ? slideContainer.data("lg-slides") : 5.1,
                    }
                }
            ]
        });
        slideContainer.removeClass("d-none");
    });
}


setTimeout(function () {
    $(".sfcc-recom-prods .new-recomm-slider").slick("refresh");
    var customRecomProds = $(".js-custom-reccom-prods").find(".slick-slide"); 
    var sfccEnsetinRecomm = $(".sfcc-recom-prods .new-recomm-slider");
    var atIndex = 0; 
    if (sfccEnsetinRecomm.length) {
        $(".sfcc-recom-prods .new-recomm-slider").slick("slickAdd", customRecomProds, atIndex);            
    }
    if ($(".js-custom-reccom-prods").length > 0) {
        $(".sfcc-recom-prods .glide-slide .product .wishlist-link").addClass("d-none");
    }
}, 3000);

setTimeout(function () {
    var uniqueItems = [];
    var isDuplicate = false;
    $(".sfcc-recom-prods .new-recomm-slider .glide-slide .product").each(function (index, element) {
        var prodId = $(element).attr("data-pid");
        
        // Check if the slide's text is already in the uniqueItems array
        if (uniqueItems.indexOf(prodId) === -1) {
            uniqueItems.push(prodId);
        } else {
            isDuplicate = true;
            $(element).parent().remove(); // Remove the duplicate slide
        }
    });
    if (isDuplicate) {
        $(".sfcc-recom-prods .new-recomm-slider").addClass("hasDuplicate");
    }
    $(".sfcc-recom-prods .new-recomm-slider").slick("refresh");
}, 5000);
$(".js-custom-reccom-prods").remove("hidden");
