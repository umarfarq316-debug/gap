"use strict";

var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");
var Logger = require("dw/system/Logger").getLogger("GapTech");

/**
 * Formats price
 * @param {Number} priceValue
 * @returns {String} formatted price
 */
function getFormattedPrice(priceValue) {
    var Money = require("dw/value/Money");
    var StringUtils = require("dw/util/StringUtils");
    var price = priceValue;
    try {
        price = new Money(price, session.currency.currencyCode);
        price = StringUtils.formatMoney(price).replace(" ", "");
    } catch (error) {
        Logger.error("Error while formatting price. Error: {0}", error.message);
    }

    return price;
}

/**
 * prepares the order model for order history page
 * @param {Object} orderResponse
 * @param {Object} currentCustomer
 * @returns {Object} order model
 */
function prepareOrderModel(orderResponse, currentCustomer) {
    var Calendar = require("dw/util/Calendar");
    var StringUtils = require("dw/util/StringUtils");
    var order = {};

    try {
        order.orderNo = orderResponse.orderNumber;
        order.orderDate = StringUtils.formatCalendar(
            new Calendar(new Date(orderResponse.orderDate)), "MM/dd/YY"
        );
        order.purchaseMode = Resource.msg("order.history.purchase.mode", "order", "Online");
        order.totalItems = orderResponse.itemDetails.length;
        order.shippedToFirstName = currentCustomer.profile.firstName || ""; //TODO we not getting first name. We have to request OLGA team to send this value. Temporarily we are getting it from profile.
        order.shippedToLastName = currentCustomer.profile.lastName || ""; //TODO we not getting last name. We have to request OLGA team to send this value.Temporarily we are getting it from profile.
        order.totalOrderValue = getFormattedPrice(orderResponse.totalOrderValue);
        order.trackingNumberMap = [];
        var trackingNumber = "";
        order.itemQty = 0;
        var unitStatus = {};
        var itemDetail = {};

        for (var i=0; i < orderResponse.itemDetails.length; i++) {
            itemDetail = orderResponse.itemDetails[i];

            for (var j=0; j < itemDetail.unitStatuses.length; j++) {
                unitStatus = itemDetail.unitStatuses[j];
                trackingNumber = unitStatus.trackingId || "";
                order.itemQty = order.itemQty + (unitStatus.quantity || 0);

                if (trackingNumber) {
                    order.trackingNumberMap.push({
                        trackingNumber: trackingNumber,
                        link: Resource.msgf("package.tracking.url", "account", null, trackingNumber)
                    });
                }
            }
        }
    } catch (error) {
        Logger.error(error.toString());
    }

    return order;
}

/**
* Returns a list of orders for the current customer
* @param {Object} currentCustomer - object with customer properties
* @param {Object} querystring - querystring properties
* @returns {Object} - orderModel of the current dw order object
* */
function getOrders(currentCustomer, querystring) {
    var orders = [];
    var filterValues = [//this is not used in phase-1. This will be implemented in next phase.
        {
            displayValue: Resource.msg("orderhistory.sixmonths.option", "order", null),
            optionValue: URLUtils.url("Order-Filtered", "orderFilter", "6").abs().toString()
        },
        {
            displayValue: Resource.msg("orderhistory.twelvemonths.option", "order", null),
            optionValue: URLUtils.url("Order-Filtered", "orderFilter", "12").abs().toString()
        }
    ];
    var nextPageLink = "";
    var hasNextPage = false;

    try {
        // get all orders for this user
        var orderHistoryApi = require("*/cartridge/scripts/helpers/orderHistoryApi");
        var result = orderHistoryApi.getOrderHistory(currentCustomer, querystring);

        if (result.error) {
            var brandHelper = require("*/cartridge/scripts/helpers/brand");
            var customerServiceLink = URLUtils.url("Page-Show", "cid", brandHelper.getContentId("customer-service")).toString();

            return {
                orders: orders,
                filterValues: filterValues,
                errorMsg: Resource.msgf("error.order.history.api", "account", "", customerServiceLink)
            };
        }

        var edges = result.data.orderList.edges;
        var edge;

        for (var i=0; i< edges.length; i++) {
            edge =  edges[i];

            if (edge.node) {
                orders.push(prepareOrderModel(edge.node, currentCustomer));
            }
        }

        if (result.data && result.data.orderList && result.data.orderList.pageInfo && result.data.orderList.pageInfo.hasNextPage) {
            nextPageLink = URLUtils.url("Order-Load", "after", result.data.orderList.pageInfo.endCursor).toString();
            hasNextPage = result.data.orderList.pageInfo.hasNextPage;
        }
    } catch (error) {
        Logger.error(error.toString());
    }

    return {
        orders: orders,
        filterValues: filterValues,
        nextPageLink: nextPageLink,
        hasNextPage: hasNextPage
    };
}


module.exports = Object.assign(module.superModule, {
    getOrders: getOrders
});
