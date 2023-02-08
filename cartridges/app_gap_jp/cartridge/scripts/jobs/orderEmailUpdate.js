"use strict";

/**
 * @module scripts/jobs/orderEmailUpdate
 *
 * @description This script is used to fetch the order's that that has undefined email address
 *
 * @context {dw.job.JobStepExecution} - Job Step
 * @scope {dw.system.Site} - Site
 *
 */

var OrderMgr = require("dw/order/OrderMgr");
var Status = require("dw/system/Status");
var Logger = require("dw/system/Logger").getLogger("Jobs", "EmailUpdate");

// Entry point of the job
function execute() {

    try {
        // Query orders based on the below criteria
        // 1. customer email is undefined

        var query = ("customerEmail = 'undefined'");

        OrderMgr.processOrders(function (order) {
            try {
                var customer = order.getCustomer();

                if (customer.registered) {
                    var emailAddress = customer && customer.profile ? customer.profile.email : "";
                    require("dw/system/Transaction").wrap(function () { //  Update order email address as well
                        order.setCustomerEmail(emailAddress);
                    });
                }
            } catch (error) {
                Logger.error("failed to update email address for order: {0}", error.toString());

                return false;
            }
        }, query);

        return new Status(Status.OK);
    } catch (e) {
        Logger.error("orderEmailUpdate job failed - {0} ", e.toString());

        return new Status(Status.ERROR, e.toString());
    }
}
module.exports = {execute: execute};
