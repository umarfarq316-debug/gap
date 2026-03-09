"use strict";
var utils = require("../utils");
var breakpointUtil = require("../util/breakpoints");
var breakpointSize = breakpointUtil.breakpoints.lg;
var windowWidth = $(window).width();

function collapseSubcateg() {
    if (windowWidth < breakpointSize) {
        $(".dropdown-collapse").on("click", function (e) {
            e.preventDefault();

            $(this).parent().toggleClass("collapsed");
        });
    }
}

function getNavHeight() {
    if (windowWidth < breakpointSize) {
        $(document).on("click", ".dropdown-toggle", function () {
            var $logoItem = $(".logo-item");
            var logoItemHeight = $logoItem.length ? $logoItem.innerHeight() : 0;
            var $memberItem = $(".member-item");
            var memberItemHeight = $memberItem.length ? $memberItem.innerHeight() : 0;
            var topNavHeight = logoItemHeight + memberItemHeight;
            var heightScreenVisible = window.innerHeight;
            var heightScreen = window.innerHeight - topNavHeight;
            var $menuInner = $(this).siblings(".dropdown-menu").find(".dropdown-menu-inner");
            var menuHeight = $menuInner.height();

            if ($(".main-nav-link").hasClass("show")) {
                $(".navbar").addClass("opened-level-2").css("height", heightScreenVisible);
            } else {
                $(".navbar").removeClass("opened-level-2").removeAttr("css");
            }

            if (menuHeight < heightScreen) {
                $(this).parents(".header-nav").addClass("no-scroll-hamburger");
            }
        });

        $(document).on("click", ".js-mobile-back-btn, .js-button-close", function () {
            if ($(".navbar").hasClass("opened-level-2")) {
                $(".navbar").removeClass("opened-level-2");
            }

            if ($(".header-nav").hasClass("no-scroll-hamburger")) {
                $(".header-nav").removeClass("no-scroll-hamburger");
            }
        });
    }
}

var modal = require("./modal");

module.exports = function () {
    require("./promoCountDown").initialize();

    var lastScrollTop = 0;
    var IsMobile = windowWidth < breakpointSize;

    $(window).on("scroll", function () {
        var position = $(window).scrollTop();
        $("header").css("height", $("header").height());
        var stickyPosition = $("header").height() - $(".navbar-header").outerHeight();
        if ($("header.br").length) {
            stickyPosition = $("header").height();
        } 
      
      if ($("header").hasClass("gap")) {
            if ($('.page[data-action="Search-Show"]').length > 0) {
                if (position > stickyPosition && (!$(".main-menu").hasClass("in"))) {
                    $("header").addClass("fixed");
                } else {
                    $("header").removeClass("fixed");
                    $("header").css("height", "auto");
                }
            } else {
                if (position < lastScrollTop && position > stickyPosition && (!$(".main-menu").hasClass("in"))) {
                    $("header").addClass("fixed");
                } else {
                    $("header").removeClass("fixed");
                    $("header").css("height", "auto");
                }
            }
         } else {
            if (IsMobile && $('.page[data-action="Search-Show"]').length > 0) {
                if (position > stickyPosition && (!$(".main-menu").hasClass("in"))) {
                    $("header").addClass("fixed");
                } else {
                    $("header").removeClass("fixed");
                    $("header").css("height", "auto");
                }
            } else {
                if (position < lastScrollTop && position > stickyPosition && (!$(".main-menu").hasClass("in"))) {
                    $("header").addClass("fixed");
                } else {
                    $("header").removeClass("fixed");
                    $("header").css("height", "auto");
                }
            }
         }
        
        
        
        lastScrollTop = position;
    });

    getNavHeight();

    $(document).ready(function () {
        if ($("header").hasClass("gap")) {
            if (localStorage.getItem("divClosedOne") !== "true") {
                // Show the div initially
                $(".header-message-gap").removeClass("d-none");
            }

            $("body").on("click", ".headerMsgImgGap", function () {
                $(".header-message-gap").remove();
                localStorage.setItem("divClosedOne", "true");
                localStorage.setItem("divClosedTimeOne", Date.now());
            });

            var twoDaysInMillisGAP = $(".header-banner-time-gap").val() * 60 * 1000; // 2 days in milliseconds
            var closedTimeGAP = localStorage.getItem("divClosedTimeOne");
            if (closedTimeGAP !== null && Date.now() - closedTimeGAP > twoDaysInMillisGAP) {
                // Show the div again after 2 days
                $(".header-message-gap").removeClass("d-none");
                localStorage.setItem("divClosedOne", "false"); // Reset the closed state
                localStorage.removeItem("divClosedTimeOne"); // Remove the closed time
            }
        }
        if ($("header").hasClass("br")) {
            if (localStorage.getItem("divClosedTwo") !== "true") {
                // Show the div initially
                $(".header-message-br").removeClass("d-none");
            }

            $("body").on("click", ".headerMsgImgBr", function () {
                $(".header-message-br").remove();
                localStorage.setItem("divClosedTwo", "true");
                localStorage.setItem("divClosedTimeTwo", Date.now());
            });

            var twoDaysInMillisBR = $(".header-banner-time-br").val() * 60 * 1000; // 2 days in milliseconds
            var closedTimeBR = localStorage.getItem("divClosedTimeTwo");
            if (closedTimeBR !== null && Date.now() - closedTimeBR > twoDaysInMillisBR) {
                // Show the div again after 2 days
                $(".header-message-br").removeClass("d-none");
                localStorage.setItem("divClosedTwo", "false"); // Reset the closed state
                localStorage.removeItem("divClosedTimeTwo"); // Remove the closed time
            }
        }

        if ($(".recentSuggestion").length) {
            var recentSuggestionsUrl = $(".recentSuggestion").val();
            $.ajax({
                url: recentSuggestionsUrl,
                method: "GET",
                dataType: "json",  
                success: function (response) {
                    renderList(response.recent.phrases);  
                },
                error: function (xhr, status, error) {
                    console.error(status, error);  
                }
            });
        }

        // Hide App download banner 
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('sourceApp') === 'nativeAppLogin') {
            $('.header-inner-msg').removeClass('d-flex').hide();
        }

    });

    $("body").on("blur", ".saved-payment-security-code", function () {
        if ($(".selected-payment").find("#saved-payment-security-code").val() != "") {
            $(".saved-payment-security-code").removeClass("is-invalid");
        } else {
            $(".saved-payment-security-code").addClass("is-invalid");
        }
    });

    $("body").on("click", ".navbar-nav .nav-item.dropdown.main-nav-link a", function () {
        if ($("header.br").length) {
            $(".modal-background").hide();
        }
    });

    $(document).on("click", ".saved-payment-security-code", function () {
        $(".saved-payment-security-code").removeClass("is-invalid");
        $(".saved-payment-security-code").removeAttr('autofocus');
        $("saved-payment-security-code").prop('autocomplete', 'off');
    });

    $(".search-field").on("keyup", function (event) {
        // Check if the "Enter" key is pressed (key code 13)
        if (event.keyCode === 13 || event.which === 13) {
            // Prevent the default form submission behavior
            event.preventDefault();

            // Trigger the click event on the search button
            $(this).closest("form").submit();
        }
    });

    $("body").on("click", ".search-link", function () {
        $(".search-mobile .header-search-input").focus();
        $(".search-mobile .header-search-input").select();
    });

    $('.header-search-input').on('keydown', function (e) {
        if (e.key === 'Enter' || e.keyCode === 13) {
            // Prevent form submission if input is empty
            if ($(this).val().trim() === '') {
                e.preventDefault();
                //alert('true');
                return false;
            }
        }
    });

    // Prevent form submission directly on submit
    $('.header-desktop-search').on('submit', function (e) {
        if($(window).width() > 767) {
            if ($('.header-search-input').val().trim() === '') {
                e.preventDefault(); // Stop form submission
                return false; // Ensure no navigation
            }
        }
    });

    $('.header-desktop-search-br').on('submit', function (e) {
        if($(window).width() > 767) {
            if ($('.header-br-search').val().trim() === '') {
                e.preventDefault(); // Stop form submission
                return false; // Ensure no navigation
            }
        }
    });

    $('.search-mobile').on('submit', function (e) {
        if ($('.modal-search').val().trim() === '') {
            e.preventDefault(); // Stop form submission
            return false; // Ensure no navigation
        }
    });

    
    // $('.onlybr').each(function () {
    //     if ($(this).find('.has-br').length === 0) {
    //         $(this).hide();
    //     }
    // });

    // $('.onlygap').each(function () {
    //     if ($(this).find('.has-gap').length === 0) {
    //         $(this).hide();
    //     }
    // });

    // ==== In the first page ====
    $(document).ready(function () {
        if (localStorage.getItem("showCancelPopup") === "1") {
            // show popup
            $("#orderCancleModal").modal("show");
    
            // auto dismiss after 6s
            setTimeout(function () {
                $("#orderCancleModal").modal("hide");
            }, 6000);
    
            // clear flag so refresh won't show again
            localStorage.removeItem("showCancelPopup");
        }

        // Error popup
        if (localStorage.getItem("showErrorPopup") === "1") {
            $(".orderErrorModal").removeClass("d-none");
            localStorage.removeItem("showErrorPopup");
        }

        $(function () {
            const urlParams = new URLSearchParams(window.location.search);
            const sourceApp = urlParams.get('sourceApp');

            if (sourceApp === 'nativeAppLogin') {
                sessionStorage.setItem("sourceApp", sourceApp);
            }

            if (sessionStorage.getItem("sourceApp") === "nativeAppLogin") {
                $(".paypay-button").addClass("d-none");
            } else {
                $(".paypay-button").removeClass("d-none");  
            }
        });
    });

    $("body").on("click", ".searchbarpdp", function () {
        $(this).focus();
    });
    //  ------ search new improvements ------ //

    $(".header-desktop-search .header-search-input").on('input', function() {
        var inputLength = $(this).val().length;
        if(inputLength === 0) {
            $(".header-desktop-search .suggestions-wrapper").hide();
        }
    });
   
    // Function to render list items
    function renderList(data) {
        if (data.length > 0) {
            $('.history-section').removeClass('d-none');
            var ul = $('.history-list'); // Get the UL element by ID
            ul.empty(); // Clear any existing items
            var historyUrl = $('#historyUrl').val();
            // Loop through the data and create list items
            $.each(data, function (index, item) {
                var li = $('<li>'); // Create a new list item with the text from the response
                let url = utils.appendParamsToUrl(historyUrl, {
                    q: item.value
                });
                var link = $('<a>').attr('href', url).text(item.value);
                var iconRemove = $('<span aria-hidden="true">').addClass('icon-del').html(' &times; ');
                iconRemove.on('click', function () {
                    sendValue(item.value); // Call sendValue function with the text of the selected list item
                });
                li.append(link).append(iconRemove); 
                ul.append(li); // Append the list item to the UL
            });
        }
    }

    var deleterecentSuggestionUrl = $(".deleterecentSuggestion").val();
    function sendValue(value) {
        var deleteurl = utils.appendParamsToUrl(deleterecentSuggestionUrl, {
            deleteKeyword: value
        });
        $.ajax({
            url: deleteurl,
            method: 'POST', // Assuming you're sending the value via POST method
            data: { data : value },
            dataType: 'json',
            success: function (response) {
                console.log('Value sent successfully:', response);
                // $('.item[data-value="' + responseValue + '"]').remove();
                var queryString = response.queryString;
                var params = new URLSearchParams(queryString);
                var deleteKeyword = params.get('deleteKeyword');

                // Find and remove the .item <li> element that contains the text matching deleteKeyword
                $('.history-list li').filter(function () {
                    return $(this).text().trim().includes(deleteKeyword);
                }).remove();

                if ($('.history-list li').length === 0) {
                    $('.history-section').addClass('d-none');
                } else {
                    $('.history-section').removeClass('d-none');  // Ensure the section is visible if there are items
                }
            },
            error: function (xhr, status, error) {
                console.error('Error sending value:', status, error);
                // Handle error response from server
            }
        });
    }

    $("body").on("click", ".borderMsgHeader", function (event) {
        event.preventDefault();
        var isAndroid = navigator.userAgent.toLowerCase().indexOf("android");
        if (isAndroid > -1) {
            window.open("https://play.google.com/store/apps/details?id=jp.co.gap.camplus.cpn", "_blank");
        } else {
            window.open("https://apps.apple.com/jp/app/id937160971", "_blank");
        }
    });

    $(document).on("click", ".overlay-dialog-trigger", function (event) {
        event.preventDefault();
        if ($("body").find("#announcement-overlay").length !== 0) {
            $("#announcement-overlay").modal("show");
        } else {
            var contentUrl = $(this).closest(".global-overlay-content").data("url");
            if (typeof contentUrl != "undefined") {
                modal.open({
                    id: "announcement-overlay",
                    url: contentUrl,
                });
            }
        }
    });

    $(document).on("click", ".js-mobile-menu-link", function () {
        if ($(document).find("header").hasClass("fixed")) {
            $("header").removeClass("fixed");
        }

        $(".promo-drawer-slot, .back-to-top").addClass("d-none");
        $("body").addClass("no-scroll");
        var storedLink = localStorage.getItem("selectedLink");
        $(".modal-background").hide();
        // Check if there is a stored link in local storage
        if (storedLink) {
            // Find the link with the stored href attribute and trigger its click event
            var selectedLink = links.filter('[href="' + storedLink + '"]');
            selectedLink.trigger("click");
            $(".modal-background").hide();
            $("nav.header-nav").removeClass("no-scroll-hamburger");
        }
    });

    $(document).on("click", ".close-button button", function () {
        $(".promo-drawer-slot, .back-to-top").removeClass("d-none");
        $("body").removeClass("no-scroll");
    });

    $(document).on("click", ".js-button-close", function () {
        $(".close-button button").trigger("click");
        $('html, body').animate({ scrollTop: $(window).scrollTop() - 10 }, 100);
    });

    $(document).on("click", ".js-mobile-back-btn", function () {
        $(".back button").trigger("click");
    });

    $(document).on("click", ".br .svg-icon-search", function () {
        $(".modal-backdrop").addClass("search-area");
    });

    collapseSubcateg();

    var links;
    if (windowWidth < breakpointSize) {
        // code for mobile menu option retain
        links = $(".nav-item.dropdown.main-nav-link a.nav-link.dropdown-toggle");
        var linkVisited = $(".dropdown-item a");
        var staticLinks = $(".static-links li a");

        // Add a click event listener to the links
        linkVisited.on("click", function () {
            // Store the href attribute of the clicked link in local storage
            localStorage.setItem(
                "selectedLink",
                $(this).parents(".nav-item.main-nav-link").find("a.nav-link").attr("href")
            );
        });

        staticLinks.on("click", function () {
            localStorage.removeItem("selectedLink");
        });
        $(".site-logo, .brand-switch, .logo-home").on("click", function () {
            localStorage.removeItem("selectedLink");
        });
    }

    var retainMenu = function () {
        // Add a listener for the window's onload event
        $(window).on("load", function () {
            var storedLink = localStorage.getItem("selectedLink");
            $(".modal-background").hide();
            // Check if there is a stored link in local storage
            if (storedLink && links) {
                // Find the link with the stored href attribute and trigger its click event
                var selectedLink = links.filter('[href="' + storedLink + '"]');
                selectedLink.trigger("click");
                $(".modal-background").hide();
                $("nav.header-nav").removeClass("no-scroll-hamburger");
            }
        });
    };

    retainMenu();

    // script for selected header link for br
    var selectedLinkId = sessionStorage.getItem("selectedLinkId");
    var selectedSubLinkId = sessionStorage.getItem("selectedSubLinkId");
    
    if ($('.page[data-action="Search-Show"]').length > 0 || $(".page.PDP-page").length > 0) { 
        if (selectedLinkId) {
            $(".menu-group .dropdown-toggle").removeClass("selected");
            $("#" + CSS.escape(selectedLinkId)).addClass("selected");
            $(".menu-group .dropdown-link").removeClass("selected");
            sessionStorage.removeItem("selectedSubLinkId");
        }
    }
    
    if ($('.page[data-action="Search-Show"]').length > 0 || $(".page.PDP-page").length > 0) { 
        if (selectedSubLinkId) {
            $(".menu-group .dropdown-toggle").removeClass("selected");
            $("#" + CSS.escape(selectedSubLinkId)).addClass("selected");
            $("#" + CSS.escape(selectedSubLinkId)).parents(".main-nav-link").find(".dropdown-toggle").addClass("selected");
        }
    }
    
    // Handle top-level menu clicks
    $(".menu-group .dropdown-toggle").click(function () {
        // e.preventDefault();
        sessionStorage.setItem("selectedLinkId", $(this).attr("id"));
    });

    // Handle sub-menu clicks
    $(".menu-group .dropdown-link").click(function () {
        // e.preventDefault();
        sessionStorage.setItem("selectedSubLinkId", $(this).attr("id"));
    });
    // script for selected header link 
    $(".mobile-menu-search,.plp-sticky-search").click(function () {
        $("#productSearch.modal.show").addClass("mobile-search-modal");
        $(".suggestions-wrapper-static").removeClass("d-none");
        $(".search-mobile .header-search-input").focus();
    });

    $('.dropdown-item.dropdown.nav-subcategory').each(function() {
        if ($(this).hasClass('accordion-true')) {
          $(this).addClass('collapsed');
        }
    });

};