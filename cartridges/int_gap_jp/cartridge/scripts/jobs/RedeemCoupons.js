"use strict";

/**
 * @module scripts/jobs/RedeemCoupons
 *
 * @description This script is used to fetch the order's that failed to redeem coupons while placing Order
 *
 * @param {dw.system.PipelineDictionary} args.PipelineDictionary - The arguments passed to the job
 * @param {dw.system.Logger} args.Logger - The logger object
 * @param {dw.system.Transaction} args.Transaction - The transaction object
 * @context {dw.job.JobStepExecution} - Job Step
 * @scope {dw.system.Site} - Site
 *
 * @returns {dw.system.Status} args.Status - The status object
 * @throws {dw.system.Exception} args.Exception - The exception object
 */

var OrderMgr = require("dw/order/OrderMgr");
var Order = require("dw/order/Order");
var Status = require("dw/system/Status");
var StringUtils = require("dw/util/StringUtils");
var Calendar = require("dw/util/Calendar");
var Logger = require("dw/system/Logger").getLogger("Jobs", "CouponRedemption");

// Entry point of the job
function execute(params) {
    try {
        // calculates the date based on the max age selected in the job, this date is used to search for orders that are older than the max age
        // maxAge is in days, 24*60*60*1000 is the number of milliseconds in a day
        var maxAge = new Date(new Date().getTime() - params.maxAge*24*60*60*1000);
        var startDate = StringUtils.formatCalendar(new Calendar(maxAge), "yyyy-MM-dd'T'HH:mm:ss");
        var maxOrders = params.maxOrders;
        var processedOrdersCount = 0;
        var processedOrders = {};

        // Query orders based on the below criteria
        // 1. Order status NEW or OPEN
        // 2. and Created after the max age
        // 3. and flagged retryCouponRedemption as true
        // 4. Orders are sorted by creation date in ascending order
        var query = StringUtils.format("(status = {0} OR status = {1}) AND creationDate > {2} AND custom.retryCouponRedemption = {3}", Order.ORDER_STATUS_NEW, Order.ORDER_STATUS_OPEN, startDate, true);
        var processCoupon = require("*/cartridge/scripts/helpers/redeemAppliedCoupons");
        OrderMgr.processOrders(function (order) {
            try {
                if (!empty(maxOrders) && processedOrdersCount >= maxOrders) {
                    return false;
                }
                
                var coupons = processCoupon.processAppliedCouponRedeem(order);

                processedOrders[order.orderNo] = coupons;

                processedOrdersCount ++;
            } catch (error) {
                
                Logger.error("failed to redeem coupon: {0}", error.toString());

                return false;
            }
        }, query);

        Logger.info("RedeemCoupons.js - Processed Orders: {0}", JSON.stringify(processedOrders, null, 2));

        return new Status(Status.OK);
    } catch (e) {
        Logger.error("RedeemCoupons.js - {0} ", e.toString());

        return new Status(Status.ERROR, e.toString());
    }
}


exports.execute = execute;
