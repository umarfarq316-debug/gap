"use strict";

/**
 * @module analytics/tealium
 * @description Tealium Analytics
 */

var utils = require("../utils");

// Formats the page name
function sliceAndConcat(data, fit) {
    var slice = data.split(":");
    var pagename = "";
    for (var i=0; i < slice.length; i++) {
        pagename += i == slice.length-1 ? (fit + ":" + "InlineBagAdd") : (slice[i] + ":");
    }
    return pagename;
}

// Formats the page name for Quick Add
function sliceAndConcatForQuickAdd(data) {
    var slice = data.split(":");
    var pagename = "";
    for (var i=0; i < slice.length; i++) {
        pagename += i == slice.length-1 ? ("QuickAdd") : (slice[i] + ":");
    }
    return pagename;
}

// Formats the page name for QuickAddStart
function sliceAndConcatForQuickAddStart(data) {
    var slice = data.split(":");
    var pagename = "";
    for (var i=0; i < slice.length; i++) {
        pagename += i == slice.length-1 ? ("" + "QuickAddStart") : (slice[i] + ":");
    }
    return pagename;
}

// Formats the Refinement values
function formatRefinementText(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

// populate needed cookie fetched from other domains
function populateCookieFromOtherDomain(partner, domains) {
    var domain;
    var queryParams = {format: "ajax"};
    var protocol = window.location.protocol + "//";

    if (domains && domains.length > 0) {
        // get domain to access
        domain = domains[0];

        // remove domain from list to avoid from re-accessing
        domains.shift();

        if (domain == window.location.hostname) {
            populateCookieFromOtherDomain(partner, domains);
        }
    }

    var _url = protocol + domain + window.TealiumCookieConfig.CROSS_DOMAIN_COOKIE_URL;
    var _data = {
        url: protocol + window.location.hostname, // current URL
        partner: partner
    };

    if (domain && partner) {
        $.ajax({
            // check the PARTNER cookie from each domain
            url: utils.appendParamsToUrl(_url, queryParams),
            type: "POST",
            dataType: "json",
            crossDomain: true,
            xhrFields: {
                withCredentials: true
            },
            data: _data,
            complete: function () {
                // do recursive function to prevent from setting the same cookie if cookie already exists in multiple domains
                populateCookieFromOtherDomain(partner, domains);
            }
        });
    }
}

// create partner cookie
function setPartnerCookie(tid, ap, index, domains) {
    var queryParams = {format: "ajax"};

    if (tid || ap) {
        queryParams.tid = tid ? tid : "";
        queryParams.ap = ap ? ap : "";
    } else {
        queryParams.index = index;
    }

    var _url = utils.appendParamsToUrl(window.TealiumCookieConfig.PARTNER_COOKIE_URL, queryParams);

    // add format to prevent custom current site from being overwritten
    var options = {
        url: _url,
        type: "POST",
        dataType: "json",
        crossDomain: true,
        timeout: 5000,
        xhrFields: {
            withCredentials: false
        },
        success:function (data) {
            if (data.success) {
                populateCookieFromOtherDomain(utils.getCookie("PARTNER"), domains);
            }
        }
    };

    if (window.TealiumCookieConfig.COOKIE_SYNC_HEADER_ENABLED) {
        options.headers = {
            Authorization: "Basic " + window.btoa(window.TealiumCookieConfig.COOKIE_SYNC_HEADER_VALUE)
        };
    }

    $.ajax(options);
}

// get url search param
// @param {string} query - query string
// @return {string} - url search param
function getUrlSearchParam(query) {
    var _urlParam = "";

    if (typeof URLSearchParams != "undefined") {
        var url = new URLSearchParams(window.location.search);
        _urlParam = url.get(query);
    } else {
        var results = new RegExp("[?&]" + query + "=([^&#]*)").exec(window.location.href);
        _urlParam = (results && results[1]) ? window.decodeURI(results[1]) : null;
    }

    return _urlParam;
}

// Returns the saved product category data from browser storage
function getTealiumProductData(productID) {
    var tealiumProductData = window.localStorage.getItem("tealiumProductData");

    if (tealiumProductData) {
        var products = JSON.parse(tealiumProductData);
        return products[productID];
    }

    return null;
}

// sets new data to the given product id to the browser storage
// @param {string} productID - product id
// @param {object} productData - product data
// @return {void}
function setTealiumProductData(productID, productData) {
    var tealiumProductData = window.localStorage.getItem("tealiumProductData");

    var products = {};
    if (tealiumProductData) {
        products = JSON.parse(tealiumProductData);
    }

    products[productID] = productData;
    window.localStorage.removeItem("tealiumProductData");
    window.localStorage.setItem("tealiumProductData", JSON.stringify(products));
}

// Removes the category data from the browser storage for the given product id
// @param {string} productID - The product ID
// @returns {void}
function removeTealiumProductData(productID) {
    if (window.localStorage.getItem("tealiumProductData")) {
        var products = JSON.parse(window.localStorage.getItem("tealiumProductData")) || {};
        delete products[productID];

        window.localStorage.removeItem("tealiumProductData");
        window.localStorage.setItem("tealiumProductData", JSON.stringify(products));
    }
}

var wishlistProducts = {
    product_category: [],
    product_cc_id: [],
    product_id: [],
    product_name: [],
    product_sku: [],
    product_brand: [],
    product_quantity: [],
    product_gross_retail: []
};

module.exports = {
    // page view
    viewData: function () {
        window.addEventListener("load", function () {
            if (window.utag) {
                var utagData = window.utag_data;

                if (utagData.product_category && utagData.product_category.length) {
                    var newProductCategory = [];
                    var newCategoryIDs = [];

                    if (utagData.product_sku && utagData.product_sku.length) {
                        // iterate through the product category and category id arrays and replace with the product category data persisted in the browser storage
                        for (var i=0; i < utagData.product_sku.length; i++) {
                            var productData = getTealiumProductData(utagData.product_sku[i]);

                            var category = productData && productData.product_category ? productData.product_category : utagData.product_category[i];
                            var categoryID = productData && productData.product_category_id ? productData.product_category_id : utagData.product_category_id[i];
                            newProductCategory.push(category);
                            newCategoryIDs.push(categoryID);
                        }

                        // set new value to product category and category id arrays
                        utagData.product_category = newProductCategory;
                        utagData.product_category_id = newCategoryIDs;
                    }
                }

                window.utag.view(utagData);
                $(document).trigger("utag:initialized");
            }
        });
    },
    // profile events
    profile: function () {

        var trackProfileEvent = function (event_name) {
            var utagData = window.utag_data || {};

            window.utag.link({
                business_unit_id: utagData.business_unit_id,
                channel: utagData.channel,
                country_code: utagData.country_code,
                currency_code: utagData.currency_code,
                entry_brand: utagData.entry_brand,
                event_name: event_name,
                locale: utagData.locale,
                page_name: utagData.page_name,
                page_type: utagData.page_type,
                session_id: utagData.session_id,
                unknown_shopper_id: utagData.unknown_shopper_id,
                user_id: utagData.user_id,
                sfcc: utagData.sfcc
            });
        };

        $(document).on("click", ".sign-out", function () {
            trackProfileEvent("sign_out");
        });

        var customerEvent = window.localStorage.getItem("customerEvent");
        window.localStorage.removeItem("customerEvent");

        if (customerEvent && typeof window.utag_data !== "undefined") {
            $(document).on("utag:initialized", function () {
                trackProfileEvent(customerEvent);
            });
        }
    },

    // Add to cart and move to bag events
    addToBag: function () {
        $(document).on("utag:afterAddToBag", function (e, data) {
            if (typeof window.utag_data === "undefined") {
                return;
            }

            var utagData = window.utag_data;
            var product = data.tealiumProduct || {};
            var priceModel = product.price;
            var prod_qty = [];
            var product_unit_price = "";
            var product_markdown_amount = [];
            var standard = priceModel && priceModel.list ? priceModel.list.value : 0;
            var sale = priceModel && priceModel.sales ? priceModel.sales.value : 0;

            prod_qty.push(product.productQty.toString() || product.selectedQuantity.toString());

            if (standard) {
                product_markdown_amount.push(((standard-sale) * product.productQty).toFixed(2));
                product_unit_price = sale;
            } else {
                if (sale != 0 && sale != standard) {
                    product_unit_price = sale;
                } else if (sale == 0 && standard != 0) {
                    product_unit_price = standard;
                }
            }

            var pageName = sliceAndConcat(utagData.page_name, product.fit);
            var viewData = {};

            var CatID = data.queryString;
            var catIdValue = CatID.split("=")[1];
            if (data.favorite) {
                viewData = {
                    business_unit_id : utagData.business_unit_id,
                    event_name : "move_to_bag",
                    product_brand : [product.brandId],
                    product_category : [product.categories.name],
                    product_category_id: [product.categories.ID],
                    product_gross_merchandise_bag : [(product_unit_price * product.productQty).toFixed(2)],
                    product_markdown_amount_bag : product_markdown_amount,
                    product_id : [product.masterId],
                    product_name : [product.productName],
                    product_quantity : prod_qty,
                    product_sku : [product.id],
                    sfcc: utagData.sfcc
                };

                window.utag.link(viewData);
            } else if (catIdValue !== "null") {
                viewData = {
                    business_unit_id : utagData.business_unit_id,
                    channel : utagData.channel,
                    event_name : "cart_add",
                    page_name : pageName,
                    page_type : "InlineBagAdd",
                    product_brand : utagData.product_brand,
                    product_category : [product.categories.name],
                    product_category_id: [product.categories.ID],
                    product_gross_merchandise : [(product_unit_price * product.productQty).toFixed(2)],
                    product_markdown_amount : product_markdown_amount,
                    product_id : [product.masterId],
                    product_name : [product.productName],
                    product_quantity : prod_qty,
                    product_sku : [product.id],
                    sfcc: utagData.sfcc,
                    hashed_customer_email: utagData.hashed_customer_email,
                    customer_uuid: utagData.customer_uuid,
                    product_cc_id: [data.product_cc_id]
                };

                window.utag.view(viewData);

                // add PDP category info to browser storage after added to bag, if available
                if (getUrlSearchParam("cid") != "undefined") {
                    setTealiumProductData(product.id, {
                        product_category: product.categories.name,
                        product_category_id: product.categories.ID
                    });
                }
            } else {
                pageName = sliceAndConcatForQuickAdd(utagData.page_name);
                viewData = {
                    business_unit_id : utagData.business_unit_id,
                    channel : utagData.channel,
                    event_name : "cart_add",
                    page_name : pageName,
                    page_type : "QuickAdd",
                    product_brand : [utagData.brand_code],
                    product_category : utagData.product_category,
                    product_category_id: [utagData.product_category_id],
                    product_gross_merchandise : [(product_unit_price * product.productQty).toFixed(2)],
                    product_markdown_amount : product_markdown_amount,
                    product_id : [product.masterId],
                    product_name : [product.productName],
                    product_quantity : prod_qty,
                    product_sku : [product.id],
                    sfcc: utagData.sfcc,
                    hashed_customer_email: utagData.hashed_customer_email,
                    customer_uuid: utagData.customer_uuid,
                    product_cc_id: [data.product_cc_id]
                };

                window.utag.view(viewData);

                // add PDP category info to browser storage after added to bag, if available
                if (getUrlSearchParam("cid") != "undefined") {
                    setTealiumProductData(product.id, {
                        product_category: product.categories.name,
                        product_category_id: product.categories.ID
                    });
                }
            }
        });
    },
    // QuickAddStart
    QuickAddStart: function () {
        $(document).on("utag:quickAddStart", function (e, product_Data) {
            var utagData = window.utag_data;
            if (typeof window.utag_data === "undefined") {
                return;
            }

            if (utagData.product_category && utagData.product_category.length) {
                var newProductCategory = [];
                var newCategoryIDs = [];

                if (utagData.product_sku && utagData.product_sku.length) {
                    // iterate through the product category and category id arrays and replace with the product category data persisted in the browser storage
                    for (var i=0; i < utagData.product_sku.length; i++) {
                        var productData = getTealiumProductData(utagData.product_sku[i]);

                        var category = productData && productData.product_category ? productData.product_category : utagData.product_category[i];
                        var categoryID = productData && productData.product_category_id ? productData.product_category_id : utagData.product_category_id[i];
                        newProductCategory.push(category);
                        newCategoryIDs.push(categoryID);
                    }

                    // set new value to product category and category id arrays
                    utagData.product_category = newProductCategory;
                    utagData.product_category_id = newCategoryIDs;
                }
            }

            var pageName = sliceAndConcatForQuickAddStart(utagData.page_name);
            window.utag.view({
                business_unit_id: utagData.business_unit_id,
                channel: utagData.channel,
                event_name: "quickadd_start",
                page_name : pageName,
                page_type : "QuickAddStart",
                product_category: [utagData.category_name],
                product_category_id: [utagData.category_id],
                product_brand: [utagData.brand_code],
                product_id: product_Data.pid ? [product_Data.pid.slice(0, 6)] : "",
                product_cc_id: product_Data.pid ? [product_Data.pid] : "",
                product_name: product_Data.productName ? [product_Data.productName] : "",
                product_size: [""],
                sfcc: utagData.sfcc
            });
        });
    },

    // save for later events
    saveForLater: function () {
        $(document).on("utag:savedForLater", function (e, product_id) {
            if (typeof window.utag_data === "undefined") {
                return;
            }

            var utagData = window.utag_data;
            var index;
            if (utagData && utagData.product_sku) {
                index = utagData.product_sku.indexOf(product_id.toString());
            }

            window.utag.link({
                business_unit_id: utagData.business_unit_id,
                event_name: "save_for_later",
                product_gross_merchandise_bag: index ? [utagData.product_gross_merchandise_bag[index]] : "",
                product_markdown_amount_bag: index ? [utagData.product_markdown_amount_bag[index]] : "",
                product_id: index ? [utagData.product_id[index]] : "",
                product_category: index ? [utagData.product_category[index]] : "",
                product_name: index ? [utagData.product_name[index]] : "",
                product_quantity: index ? [utagData.product_quantity[index]] : "",
                product_size: index ? [utagData.product_size[index]] : "",
                product_sku: index ? [utagData.product_sku[index]] : "",
                sfcc: utagData.sfcc
            });
        });
    },
    bopisSelected: function () {
        $(document).on("utag:bopisSelected", function () {
            if (!window.utag || typeof window.utag.link !== "function" || !window.utag_data) return;

            var d = window.utag_data;

            function pickArr(primary, fallback) {
                if (Array.isArray(primary) && primary.length) return primary;
                if (Array.isArray(fallback) && fallback.length) return fallback;
                return [];
            }

            window.utag.link({
                event_name: "bopis_selected",
                business_unit_id: d.business_unit_id,
                page_name: d.page_name,
                page_type: d.page_type,
                recognition_status: d.recognition_status, // ok if undefined

                product_brand: pickArr(d.product_brand_bag, d.product_brand),
                product_category: pickArr(d.product_category_bag, d.product_category),
                product_cc_id: pickArr(String(d.product_sku).slice(0, 9), d.product_cc_id),

                // ShoppingBag uses *_bag (your dump shows product_gross_merchandise_bag)
                product_gross_merchandise: pickArr(d.product_gross_merchandise_bag, d.product_gross_merchandise),

                product_id: pickArr(d.product_id_bag, d.product_id),
                product_name: pickArr(d.product_name_bag, d.product_name),
                product_sku: pickArr(d.product_sku_bag, d.product_sku),

                sfcc: d.sfcc
            });
        });
    },
    // refinements filter
    refinements: function () {
        $(document).on("utag:afterRefinementsSelected", function () {
            if (typeof window.utag_data === "undefined") {
                return;
            }

            var utagData = window.utag_data;
            var refinement = [];

            $(".refinements .refinement").each(function () {
                var data = "";
                var refinementData = [];
                var count = 0;
                var title = $.trim($(this).find(".refinement-name").text());
                if ($(this).hasClass("price-refinement")) {
                    var min = $(".range-min").val();
                    var max = $(".range-max").val();
                    if (min != "null" && max != "null") {
                        data = parseInt(min, 10) + "-" + parseInt(max, 10);
                    }
                } else {
                    $(this).find("ul .selected").each(function () {
                        var colorRefinement = $(this).parent(".color-selected");
                        var text = colorRefinement.length ? colorRefinement.siblings(".color-name").text() : $(this).text();
                        var refinementText = formatRefinementText($.trim(text));
                        data += count == 0 ? refinementText : (":" + refinementText);

                        count++;
                    });
                }
                refinementData.push(formatRefinementText(title));
                refinementData.push(data);
                refinement.push(refinementData);
            });

            var header = [];
            var val = [];
            if (refinement.length > 0) {
                for (var i=0; i < refinement.length; i++) {
                    if (refinement[i][1] != "") {
                        header.push(refinement[i][0]);
                        val.push(refinement[i][1]);
                    }
                }
            }

            window.utag.link({
                business_unit_id: utagData.business_unit_id,
                channel: utagData.channel,
                country_code: utagData.country_code,
                currency_code: utagData.currency_code,
                entry_brand: utagData.entry_brand,
                event_name: "refinement",
                locale: utagData.locale,
                page_name: utagData.page_name,
                page_type: utagData.page_type,
                pagination: "Pagination: 1",
                session_id: utagData.session_id,
                unknown_shopper_id: utagData.unknown_shopper_id,
                user_id: utagData.user_id,
                sfcc: utagData.sfcc
            });

            window.utag.view({
                browse_refine_type: header.length > 0 ? header : "",
                browse_refine_value: val.length > 0 ? val : ""
            });
        });
    },

    // forgot password
    forgotPassword: function () {
        $(document).on("click", ".password-reset", function () {
            var utagData = window.utag_data || {};

            window.utag.link({
                business_unit_id: utagData.business_unit_id,
                event_name: "forgot_password",
                page_name: utagData.page_name,
                page_type: utagData.page_type,
                sfcc: utagData.sfcc
            });
        });
    },

    // Size Chart
    sizeChart: function () {
        $(document).on("utag:sizeChart", function () {
            if (typeof window.utag_data === "undefined") {
                return;
            }

            var utagData = window.utag_data;

            window.utag.view({
                business_unit_id: utagData.business_unit_id,
                sfcc: utagData.sfcc,
                page_type: "SizeChart",
                channel: "gp:SizeChart",
                page_name: "gp:browse:SizeChart",
                hashed_customer_email: utagData.hashed_customer_email,
                customer_uuid: utagData.customer_uuid
            });
        });
    },

    // Remove Products from Cart
    removeProduct: function () {
        $(document).on("utag:removeCartItem", function (e, data) {
            if (typeof window.utag_data === "undefined") {
                return;
            }

            var utagData = window.utag_data;
            var productID = data.productID;
            var cartData = $("[name=\"tealium-cart-data\"]").length ? JSON.parse($("[name=\"tealium-cart-data\"]").val()) : utagData;
            var idx;
            if (cartData && cartData.product_sku) {
                idx = cartData.product_sku.indexOf("" + productID);
            }

            var productLine = {
                business_unit_id: utagData.business_unit_id,
                event_name: "cart_remove",
                page_name: utagData.page_name,
                page_type: utagData.page_type,
                channel: utagData.channel,
                product_brand: idx ? [cartData.product_brand[idx]] : "",
                product_category: idx ? [cartData.product_category[idx]] : "",
                product_gross_merchandise_bag: idx ? [cartData.product_gross_merchandise_bag[idx]] : "",
                product_markdown_amount_bag: idx ? [cartData.product_markdown_amount_bag[idx]] : "",
                product_id: [productID],
                product_name: idx ? [cartData.product_name[idx]] : "",
                product_quantity: idx ? [cartData.product_quantity[idx]] : "",
                product_sku: idx ? [cartData.product_sku[idx]] : "",
                sfcc: utagData.sfcc
            };

            window.utag.link(productLine);

            // removes the saved product category info from the browser storage
            removeTealiumProductData(productID);
        });
    },

    // Sets PARTNER Cookie
    setPartnerCookie: function () {
        try {
            if (window.TealiumCookieConfig == "undefined") {
                return;
            }

            var tid = getUrlSearchParam("tid");
            var ap = getUrlSearchParam("ap");

            // Check if referer is equal to  tealium referer sitepref
            var crossDomains = JSON.parse(window.TealiumCookieConfig.CROSS_DOMAIN_URLS);
            var tealiumReferrers = window.TealiumCookieConfig.REFERRERS;
            var referrer = document.referrer;
            var index = -1;

            if (referrer) {
                for (var i = 0; i < tealiumReferrers.length ; i++) {
                    if (referrer.indexOf(tealiumReferrers[i].url) >= 0) {
                        index = i;
                        break;
                    }
                }
            }

            // check if we need to set a partner cookie with given tid ap and index of referer
            if (tid || ap || index != -1) {
                // always overwrite partner cookie if needed parameters are present
                setPartnerCookie(tid, ap, index, crossDomains);
            }
        } catch (error) {
            console.error("Error in tealium.js: " + error);
        }
    },

    errorPage: function () {
        $(document).on("utag:checkoutError", function (event, data) {
            if (typeof window.utag_data === "undefined") {
                return;
            }

            var utagData = window.utag_data;
            var viewData = {
                business_unit_id : utagData.business_unit_id,
                channel : utagData.channel,
                page_name : utagData.page_name,
                page_type : "Checkout",
                sfcc: utagData.sfcc,
                customer_uuid: utagData.customer_uuid || "",
                hashed_customer_email: utagData.hashed_customer_email || "",
                error_message: data.errorMessage
            };

            window.utag.view(viewData);
        });
    },

    checkout: function () {
        $(document).on("utag:checkout", function (event, data) {
            if (typeof window.utag_data === "undefined") {
                return;
            }

            var utagData = window.utag_data;
            if (utagData && utagData.event_name != null) {
                delete utagData.event_name;
            }
            var pageNameChunks = utagData.page_name.split(":");
            pageNameChunks.pop();

            pageNameChunks.push(data.checkoutStage);
            utagData.page_name = pageNameChunks.join(":");

            window.utag.view(utagData);
        });
    },

    applePayProceedCheckout: function () {
        $(document).on("utag:applePayProceedCheckout", function () {
            if (typeof window.utag_data === "undefined") {
                return;
            }    
            var viewData = {
                event_name: "applepay"
            };

            window.utag.data = { ...window.utag.data, ...viewData };
            window.utag.view(viewData);
        });
    },

    applePayOrderConfirmation: function () {
        $(document).on("utag:applePayOrderConfirmation", function () {
            if (typeof window.utag_data === "undefined") {
                return;
            }    
            var utagData = window.utag_data;  

            var viewData = {
                order_payment_type : utagData.order_payment_type,
            };
            window.utag.data = { ...window.utag.data, ...viewData };   
            window.utag.view(viewData);
        });
    },

    addToFavorite: function () {
        $(document).on("utag:addtofavorite", function (e, data) {
            if (typeof window.utag_data === "undefined" || !data) {
                return;
            }

            var utagData = window.utag_data;
            var standard = (data.product && data.product.price && data.product.price.list) ? data.product.price.list.value : 0;
            var sale = (data.product && data.product.price && data.product.price.sales) ? data.product.price.sales.value : 0;
            var product_unit_price = 0;

            if (standard) {
                product_unit_price = sale;
            } else if (sale !== 0 && sale !== standard) {
                product_unit_price = sale;
            } else if (sale === 0 && standard !== 0) {
                product_unit_price = standard;
            }

            var utag_data = {
                event_name: "favorite_added",
                business_unit_id: [utagData.business_unit_id],
                page_name: utagData.page_name,
                page_type: utagData.page_type,
                product_brand: data.product ? data.product.brand.toUpperCase() : "",
                product_category: utagData.category_name ? utagData.category_name : "",
                product_cc_id: data.product ? data.product.id : "",
                product_gross_merchandise: data.product ? ((product_unit_price * data.product.minOrderQuantity).toFixed(2)) : "",
                product_id: data.pid ? data.product.masterId : "",
                product_name: data.product ? data.product.productName: "",
                recognition_status: "authenticated"
            };

            window.utag.link(utag_data);
        });
    },

    removeFromFavorite: function () {
        $(document).on("utag:removefromfavorite", function (e, data) {
            if (typeof window.utag_data === "undefined" || !data) {
                return;
            }

            var utagData = window.utag_data;
            var standard = (data.product && data.product.price && data.product.price.list) ? data.product.price.list.value : 0;
            var sale = (data.product && data.product.price && data.product.price.sales) ? data.product.price.sales.value : 0;
            var product_unit_price = 0;

            if (standard) {
                product_unit_price = sale;
            } else if (sale !== 0 && sale !== standard) {
                product_unit_price = sale;
            } else if (sale === 0 && standard !== 0) {
                product_unit_price = standard;
            }

            var utag_data = {
                event_name: "favorite_removed",
                business_unit_id: utagData.business_unit_id,
                page_name: utagData.page_name,
                page_type: utagData.page_type,
                product_brand: data.product ? data.product.brand.toUpperCase() : "",
                product_category: utagData.category_name ? utagData.category_name : "",
                product_cc_id: data.product ? data.product.id : "",
                product_gross_merchandise: data.product ? ((product_unit_price * data.product.minOrderQuantity).toFixed(2)) : "",
                product_id: data.product ? data.product.masterId : "",
                product_name: data.product ? data.product.productName : "",
                recognition_status: "authenticated"
            };

            window.utag.link(utag_data);
        });
    },

    viewFavorite: function () {
        $(document).off("utag:viewfavorite");
        $(document).on("utag:viewfavorite", function (e, wishlistDataArray) {
            if (typeof window.utag_data === "undefined" && (!Array.isArray(wishlistDataArray) || wishlistDataArray.length === 0)) {
                return;
            }
            var utagData = window.utag_data;

            wishlistDataArray.forEach(function (data) {
                if (wishlistProducts.product_id.indexOf(data.product_id) === -1) {
                    wishlistProducts.product_cc_id.push(data.product_cc_id);
                    wishlistProducts.product_id.push(data.product_id);
                    wishlistProducts.product_name.push(data.product_name);
                    wishlistProducts.product_brand.push(data.product_brand.toUpperCase());
                    wishlistProducts.product_quantity.push(data.product_quantity);
                    wishlistProducts.product_gross_retail.push(data.product_gross_retail);
                    if (data.product_category) wishlistProducts.product_category.push(data.product_category);
                }
            });

            var utagViewData = {
                channel: utagData.channel,
                product_brand : wishlistProducts.product_brand,
                product_quantity : wishlistProducts.product_quantity,
                product_category : wishlistProducts.product_category,
                product_gross_retail : wishlistProducts.product_gross_retail,
                page_name : utagData.page_name,
                business_unit_id : utagData.business_unit_id,
                page_type : utagData.page_type,
                product_cc_id : wishlistProducts.product_cc_id,
                product_id : wishlistProducts.product_id,
                product_name : wishlistProducts.product_name,
            };

            window.utag_data = { ...window.utag_data, ...utagViewData };
            window.utag.view(utagViewData);
        });
    },
};
