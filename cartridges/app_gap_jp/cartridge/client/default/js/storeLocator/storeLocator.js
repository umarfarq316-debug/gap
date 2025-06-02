/* globals google */
"use strict";

var SkeletonLoader = require("../util/skeletonLoader");
var storesResponseLoader = new SkeletonLoader(SkeletonLoader.STORE_LOCATOR);

/**
 * appends params to a url
 * @param {string} url - Original url
 * @param {Object} params - Parameters to append
 * @returns {string} result url with appended parameters
 */
function appendToUrl(url, params) {
    var newUrl = url;
    newUrl += (newUrl.indexOf("?") !== -1 ? "&" : "?") + Object.keys(params).map(function (key) {
        return key + "=" + encodeURIComponent(params[key]);
    }).join("&");

    return newUrl;
}

/**
 * Uses google maps api to render a map
 */
function maps() {
    var map;
    var zoom;
    var standAloneStoreObj = document.querySelector(".standalone");
    if (standAloneStoreObj) {
        zoom = parseInt($(".results").data("radius"), 10);
    } else {
        zoom = 5.85;
    }
    
    try {
        var infowindow = new google.maps.InfoWindow();
        // Init Japan Map in the center of the viewport
        var latlng = new google.maps.LatLng(35.6762, 139.6503);
        var mapOptions = {
            scrollwheel: false,
            zoom: zoom,
            center: latlng
        };

        map = new google.maps.Map($(".map-canvas")[0], mapOptions);
        var mapdiv = $(".map-canvas").attr("data-locations");

        mapdiv = JSON.parse(mapdiv);

        var bounds = new google.maps.LatLngBounds();

        var gapSvgIcon = `<svg width='24' height='30' viewBox='0 0 24 30' fill='none' xmlns='http://www.w3.org/2000/svg'>
                <path fill-rule='evenodd' clip-rule='evenodd'
                    d='M24 12.333C24 21.6663 12 29.6663 12 29.6663C12 29.6663 0 21.6663 0 12.333C9.87562e-08 5.70559 5.37258 0.333008 12 0.333008C18.6274 0.333008 24 5.70559 24 12.333Z'
                    fill='#002554' />
                <path fill-rule='evenodd' clip-rule='evenodd'
                    d='M12 16.333C14.2091 16.333 16 14.5421 16 12.333C16 10.1239 14.2091 8.33301 12 8.33301C9.79086 8.33301 8 10.1239 8 12.333C8 14.5421 9.79086 16.333 12 16.333Z'
                    fill='white' />
                </svg>`;

        var brSvgIcon = `<svg width='25' height='30' viewBox='0 0 25 30' fill='none' xmlns='http://www.w3.org/2000/svg'>
                <path fill-rule='evenodd' clip-rule='evenodd'
                    d='M24.5 12.333C24.5 21.6663 12.5 29.6663 12.5 29.6663C12.5 29.6663 0.5 21.6663 0.5 12.333C0.5 5.70559 5.87258 0.333008 12.5 0.333008C19.1274 0.333008 24.5 5.70559 24.5 12.333Z'
                    fill='#231F20' />
                <path fill-rule='evenodd' clip-rule='evenodd'
                    d='M12.5 16.333C14.7091 16.333 16.5 14.5421 16.5 12.333C16.5 10.1239 14.7091 8.33301 12.5 8.33301C10.2909 8.33301 8.5 10.1239 8.5 12.333C8.5 14.5421 10.2909 16.333 12.5 16.333Z'
                    fill='white' />
                </svg>`;

        var svgIcon = $("header.gap").length ? gapSvgIcon : brSvgIcon;

        var url = "data:image/svg+xml;charset=UTF-8;base64," + window.btoa(svgIcon);

        // Customized google map marker icon with svg format
        var markerImg = {
            url: url,
            anchor: new google.maps.Point(13, 30),
            labelOrigin: new google.maps.Point(12, 12)
        };

        Object.keys(mapdiv).forEach(function (key) {
            var item = mapdiv[key];
            var storeLocation = new google.maps.LatLng(item.latitude, item.longitude);
            var marker = new google.maps.Marker({
                position: storeLocation,
                map: map,
                title: item.name,
                icon: markerImg
            });

            marker.addListener("click", function () {
                infowindow.setOptions({
                    content: item.infoWindowHtml
                });
                infowindow.open(map, marker);
            });

            // Create a minimum bound based on a set of storeLocations
            bounds.extend(marker.position);
        });
        // Fit the all the store marks in the center of a minimum bounds when any store has been found.
        if (mapdiv && mapdiv.length !== 0) {
            if (mapdiv.length === 1) {
                var singleLocation = new google.maps.LatLng(mapdiv[0].latitude, mapdiv[0].longitude);
                map.setCenter(singleLocation);
                if (standAloneStoreObj) {
                    map.setZoom(zoom);
                } else {
                    map.setZoom(12);
                }
            } else {
                map.fitBounds(bounds);
            }
        }
        window.localStorage.setItem("mapsErrorReload", true);
    } catch (error) {
        var errordiv = $(".map-canvas").find("store-locator-no-apiKey") ;
        var mapsErrorReload = window.localStorage.getItem("mapsErrorReload");
        $.spinner().start();

        if (!mapsErrorReload || mapsErrorReload == null) {
            window.localStorage.setItem("mapsErrorReload", true);
            window.location.reload();
        }
        errordiv.empty().append($(".map-canvas").data("error-message"));
        errordiv.removeClass("d-none");
        $.spinner().stop();
    }
}

/**
 * Renders the results of the search and updates the map
 * @param {Object} data - Response from the server
 */
function updateStoresResults(data) {
    var $resultsDiv = $(".results");
    var $mapDiv = $(".map-canvas");
    var hasResults = data.stores.length > 0;

    if (!hasResults) {
        $(".store-locator-no-results").removeClass("d-none");
    } else {
        $(".store-locator-no-results").addClass("d-none");
    }

    $resultsDiv.empty()
        .data("has-results", hasResults)
        .data("radius", data.radius)
        .data("search-key", data.searchKey);

    $mapDiv.attr("data-locations", data.locations);

    if ($mapDiv.data("has-google-api")) {
        maps();
    } else {
        $(".store-locator-no-apiKey").removeClass("d-none");
    }

    if (data.storesResultsHtml) {
        $resultsDiv.append(data.storesResultsHtml);
    }

    $(".store-phone-number").text(function (i, text) { // format phone number
        return text.replace(/(\d{2})(\d{4})(\d{4})/, "$1-$2-$3");
    });

    currentHours();
}

/**
 * Search for stores with new zip code
 * @param {HTMLElement} element - the target html element
 * @returns {boolean} false to prevent default event
 */
function search(element) {
    var geocoder = new google.maps.Geocoder();
    var $form = element.closest(".store-locator");
    var searchKeyWord = $form.find("[name='postalCode']").val();

    if (!searchKeyWord) {
        $("form.store-locator input").addClass("is-invalid");
        $("#store-postal-code-error").text("Please enter keyword").show();

        return;
    } else {
        $("#store-postal-code-error").hide();
        $("form.store-locator input").removeClass("is-invalid");
    }

    storesResponseLoader($(".loader-content")).start();

    geocoder.geocode({
        "address" : searchKeyWord
    }, function (results, status) {
        var radius = $(".results").data("radius");
        var url = $form.attr("action");
        var payload = $form.is("form") ? $form.serialize() : { postalCode: $form.find("[name='postalCode']").val() };
        if (status == google.maps.GeocoderStatus.OK || status == google.maps.GeocoderStatus.ZERO_RESULTS) {
            var urlParams ={
                lat : results ? results[0].geometry.location.lat() : null,
                long : results ? results[0].geometry.location.lng() : null,
                radius: radius
            };
            url = appendToUrl(url, urlParams);
            $.ajax({
                url: url,
                type: $form.attr("method"),
                data: payload,
                dataType: "json",
                success: function (data) {
                    storesResponseLoader($(".loader-content")).stop();
                    updateStoresResults(data);
                    $(".select-store").prop("disabled", true);
                }
            });
        } else {
            console.log("Geocoder: something got wrong: " + status);
        }
    });

    return false;
}

function currentHours() {
    var Weekdays = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    var now = new Date();
    var currentDay = Weekdays[now.getDay()]; //eslint-disable-line
    var matcher = new RegExp(`\\b${currentDay}\\b`, "gi");
    $(".store-detail-card").each(function () {
        var $thisHours = $(this).find(".office-hours." + currentDay).text();
        $(this).find(".today-business-hours-time").text($thisHours.replace(matcher, ""));
    });
}

window.onload = function () {
    currentHours();
};

// Updates the reset button
function updateResetButton() {
    var action = $(".store-search-input").val() !== "" ? "removeClass" : "addClass";
    $(".btn-search-reset")[action]("d-none");
}

module.exports = {
    init: function () {
        if ($(".map-canvas").data("has-google-api")) {
            maps();
        } else {
            $(".store-locator-no-apiKey").removeClass("d-none");
        }
    },

    detectLocation: function () {
        // clicking on detect location.
        $(".detect-location").on("click", function () {
            $.spinner().start();
            if (!navigator.geolocation) {
                $.spinner().stop();
                return;
            }

            navigator.geolocation.getCurrentPosition(function (position) {
                var $detectLocationButton = $(".detect-location");
                var url = $detectLocationButton.data("action");
                var radius = $(".results").data("radius");
                var urlParams = {
                    radius: radius,
                    lat: position.coords.latitude,
                    long: position.coords.longitude
                };

                url = appendToUrl(url, urlParams);
                $.ajax({
                    url: url,
                    type: "get",
                    dataType: "json",
                    success: function (data) {
                        $.spinner().stop();
                        updateStoresResults(data);
                        $(".select-store").prop("disabled", true);
                    }
                });
            });
        });
    },

    search: function () {
        $(".store-locator-container form.store-locator").submit(function (e) {
            e.preventDefault();
            search($(this));
        });
        $(".store-locator-container .btn-storelocator-search[type='button']").click(function (e) {
            e.preventDefault();
            search($(this));
        });
    },

    ResetSearch: function () {
        $("input.store-search-input").on("keyup", function () {
            updateResetButton();
        });

        $(".btn-search-reset").on("click", function (e) {
            e.preventDefault();
            $("input.store-search-input").val("");
            updateResetButton();
        });
    },

    changeRadius: function () {
        $(".store-locator-container .radius").change(function () {
            var radius = $(this).val();
            var searchKeys = $(".results").data("search-key");
            var url = $(this).data("action-url");
            var urlParams = {};

            if (searchKeys.postalCode) {
                urlParams = {
                    radius: radius,
                    postalCode: searchKeys.postalCode
                };
            } else if (searchKeys.lat && searchKeys.long) {
                urlParams = {
                    radius: radius,
                    lat: searchKeys.lat,
                    long: searchKeys.long
                };
            }

            url = appendToUrl(url, urlParams);
            var dialog = $(this).closest(".in-store-inventory-dialog");
            var spinner = dialog.length ? dialog.spinner() : $.spinner();
            spinner.start();
            $.ajax({
                url: url,
                type: "get",
                dataType: "json",
                success: function (data) {
                    spinner.stop();
                    updateStoresResults(data);
                    $(".select-store").prop("disabled", true);
                }
            });
        });
    },
    selectStore: function () {
        $(".store-locator-container").on("click", ".select-store", (function (e) {
            e.preventDefault();
            var selectedStore = $(":checked", ".results-card .results");
            var data = {
                storeID: selectedStore.val(),
                searchRadius: $("#radius").val(),
                searchPostalCode: $(".results").data("search-key").postalCode,
                storeDetailsHtml: selectedStore.siblings("label").find(".store-details").html(),
                event: e
            };

            $("body").trigger("store:selected", data);
        }));
    },
    updateSelectStoreButton: function () {
        $("body").on("change", ".select-store-input", (function () {
            $(".select-store").prop("disabled", false);
        }));
    }
};
