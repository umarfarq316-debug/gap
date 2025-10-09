"use strict";

var Logger = require("dw/system/Logger").getLogger("GapTech");

/**
 * Quries orders and exports them to GAP System
 * @param {Object} params - config attributes(orderProcessLimit) for this job
 * @returns {Object} Returns the status of the job
 */
function exportOrders(params) {
    var Status = require("dw/system/Status");

    try {
        var Order = require("dw/order/Order");
        var OrderMgr = require("dw/order/OrderMgr");
        var Site = require("dw/system/Site");
        var Calendar = require("dw/util/Calendar");
        var preferences = require("*/cartridge/scripts/helpers/preference");
        var isExportSyntheticOrder = preferences.getValue("isExportSyntheticOrder");
        var successExportCount = 0;

        var orderProcessLimit = params.orderProcessLimit || 1000; //limits the number of orders that can be procressed in a single job run. By default it can process 1000 orders.
        var count = 0;
        var order;

        var orderPastDaysLimit = params.orderPastDaysLimit || 20; //Limits the number of orders in the past by days
        var ordersProcessStartDate = Site.getCalendar();
        ordersProcessStartDate.add(Calendar.DAY_OF_YEAR, (-1 * (orderPastDaysLimit)));

        var ordersProcessDayTime = ordersProcessStartDate.getTime();
        // Quries orders for which Order Confirmation Status = Confirmed AND Order Status != Failed AND (Export Status = EXPORT FAILED OR EXPORT READY)
        var orderIterator = 
            OrderMgr.searchOrders("confirmationStatus = {0} AND status != {1} AND status != {2} AND (custom.isSyntheticOrder != true) AND (exportStatus = {3} OR exportStatus = {4}) AND creationDate > {5}", "creationDate asc",
            Order.CONFIRMATION_STATUS_CONFIRMED, 
            Order.ORDER_STATUS_FAILED,
            Order.ORDER_STATUS_CANCELLED,
            Order.EXPORT_STATUS_FAILED, 
            Order.EXPORT_STATUS_READY, 
            ordersProcessDayTime);
        Logger.info("Export orders job started. Order count - {0}", orderIterator.count);
        while (orderIterator.hasNext() && count < orderProcessLimit) {
            order = orderIterator.next();
            if ((isExportSyntheticOrder && order.custom.isSyntheticOrder) || !order.custom.isSyntheticOrder) {
                var exportResult = processOrdersForExport(order);
                if (exportResult.error) {
                    Logger.error("exportOrdersToOms.js - Error while exporting order - {0}, Error {1} ", order.getOrderNo(), exportResult.error ? exportResult.error.message : "");
                }
                count++;
                if (order.getExportStatus().getValue() == Order.EXPORT_STATUS_EXPORTED) {
                    successExportCount = successExportCount + 1;
                }
            }
        }
        Logger.info("Export order job, processed order count - {0}, successfuly exported order count {1}", count, successExportCount);
        return new Status(Status.OK);
    } catch (e) {
        Logger.error("exportOrdersToOms.js - {0} ", e.toString());
        return new Status(Status.ERROR, e.toString());
    }
}

/**
 * Makes the service call for an order to OMS place order service from GAP.
 * If service call is success, sets the order export status to exported.
 * If service call fails or times out, sets the order export status to export failed.
 * @param {dw.order.Order} order
 */
function processOrdersForExport(order) {
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");

    try {
        var result = COHelpers.submitOrder(order, true);
    } catch (error) {
        Logger.error("exportOrdersToOms.js - Error while exporting order - {0}, Error {1} ", order.getOrderNo(), error.toString());
    }
    return result;
}

module.exports = {exportOrders: exportOrders};
