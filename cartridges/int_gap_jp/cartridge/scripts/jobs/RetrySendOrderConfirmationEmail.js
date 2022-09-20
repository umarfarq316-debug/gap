"use strict";

/**
 * @module scripts/jobs/RetrySendOrderConfirmationEmail
 *
 * @description This script is used to fetch the order's that failed to send confirmation email and resend it.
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

//API includes
var Transaction = require("dw/system/Transaction");
var OrderMgr = require("dw/order/OrderMgr");
var Order = require("dw/order/Order");
var Status = require("dw/system/Status");
var Logger = require("dw/system/Logger").getLogger("Jobs", "CustomerNotification");

// Entry point of the job
function execute(params) {
    var preferences = require("*/cartridge/scripts/helpers/preference");

    // checks if preference orderConfirmationNotifications Enabled and terminates the job if it is disabled
    if (!preferences.getValue("orderConfirmationNotificationsEnabled")) {
        return new Status(Status.OK, "OK", "Order confirmation notification disabled.");
    }

    var order;
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");

    // This function triggers the API to send email
    // @param {dw.order.Order} order - The order object
    var sendEmail = function () {
        try {
            var email = COHelpers.sendConfirmationEmail(order);

            // marks the order as sent if the email was sent successfully
            // if the email was not sent successfully, the order will be picked up in the next job execution
            if (!email.error) {
                Transaction.wrap(function () {
                    order.custom.retryGapTechCustomerNotification = false;
                });
            }
        } catch (error) {
            Logger.error("RetrySendOrderConfirmationEmail.js - {0} ", error.toString());

            return false;
        }
    };

    try {
        // calculates the date based on the max age selected in the job, this date is used to search for orders that are older than the max age
        // maxAge is in days, 24*60*60*1000 is the number of milliseconds in a day
        var maxAge = new Date(new Date().getTime() - params.maxAge*24*60*60*1000);

        // Query orders based on the below criteria
        // 1. Order status EXPORTED
        // 2. and Created after the max age
        // 3. and flagged retryGapTechCustomerNotification as true or orders that do not have a cnpId (Notification success ID)
        // 4. Orders are sorted by creation date in ascending order
        var orderIterator = OrderMgr.searchOrders("exportStatus = {0} AND creationDate > {1} AND (custom.retryGapTechCustomerNotification = {2} OR custom.cnpId = NULL)", "creationDate asc",  Order.EXPORT_STATUS_EXPORTED, maxAge, true);

        while (orderIterator.hasNext()) {
            order = orderIterator.next();
            sendEmail();
        }

        return new Status(Status.OK);
    } catch (e) {
        Logger.error("RetrySendOrderConfirmationEmail.js - {0} ", e.toString());

        return new Status(Status.ERROR, e.toString());
    }
}



exports.execute = execute;
