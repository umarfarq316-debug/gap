'use strict';

var Logger = require('dw/system/Logger');
var OrderMgr = require('dw/order/OrderMgr');
var Status = require('dw/system/Status');
var Transaction = require("dw/system/Transaction");

/**
 * Job to fetch and fail orders created within (current date - 24 hours - params.hours).
 */
function execute(params) {
    try {
        var failedOrdersCount = 0;
        var hours = params.hours || 24; // Default to 24 if not provided
        var failOrdersHours = new Date();

        // Subtract (24 + hours) from the current date
        failOrdersHours.setTime(failOrdersHours.getTime() - ((24 + hours) * 60 * 60 * 1000));

        var orderQuery = "creationDate >= {0} AND status = {1} AND exportStatus = {2}";
        var orderIterator = OrderMgr.queryOrders(
            orderQuery,
            "creationDate desc",
            failOrdersHours,
            dw.order.Order.ORDER_STATUS_CREATED,
            dw.order.Order.EXPORT_STATUS_NOTEXPORTED
        );

        try {
            while (orderIterator.hasNext()) {
                var order = orderIterator.next();
                try {
                    // Mark order as failed
                    Transaction.wrap(function () { OrderMgr.failOrder(order, true); });
                    failedOrdersCount++;
                    Logger.info("Order {0} marked as failed.", order.orderNo);
                } catch (e) {
                    Logger.error("Error failing order {0}: {1}", order.orderNo, e.toString());
                }
            }
        } finally {
            orderIterator.close();
        }

        Logger.info("Job completed. Total orders failed: {0}", failedOrdersCount);
        return new Status(Status.OK, "OK", "Job completed successfully.");
    } catch (error) {
        Logger.error("Error in job execution: {0}", error.toString());
        return new Status(Status.ERROR, "ERROR", "Job execution failed.");
    }
}

module.exports.execute = execute;
