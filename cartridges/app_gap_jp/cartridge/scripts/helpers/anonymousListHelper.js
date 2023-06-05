'use strict';

var Site = require('dw/system/Site');
var Transaction = require('dw/system/Transaction');

/**
 * Adds a product to the anonymous list for a specific customer.
 * @param {dw.customer.Customer} customer - The current customer.
 * @param {dw.catalog.Product} product - The product to add.
 * @param {number} quantity - The quantity to add.
 * @param {dw.order.Basket} currentBasket - The current basket.
 * @returns {string} - The updated anonymous list as a string.
 */
function updateAnonymousListForCustomer(req, currentBasket) {
    var maxListSize = Site.getCurrent().getCustomPreferenceValue("saveLaterListLength");
    var customer = req.currentCustomer; 
    var anonymousListString = getAnonymousListForCustomer(customer);
    var anonymousList = [];
    var productLineItems, quantity, product;

    if (currentBasket) {
        productLineItems = currentBasket.getAllProductLineItems();
    } 
    if (productLineItems && productLineItems.length == 0) {
        if (customer && customer.raw && customer.raw.profile && customer.raw.profile.custom) {
            Transaction.wrap(function () {
                customer.raw.profile.custom.anonymousList = '';
            });
            return;
        } else {
            // Handle anonymous list storage for non-authenticated customers
        }
    }

    for (var i = 0; productLineItems && i < productLineItems.length; i++) {
        var item = productLineItems[i];
        quantity = item.quantityValue;
        product = item.product;

        var pid = product.ID;
        var qty = quantity;

        if (empty(anonymousListString)) {
            if (productLineItems.length === 1) {
                var list = pid + '|' + qty;

                if (customer && customer.raw && customer.raw.profile && customer.raw.profile.custom) {
                    Transaction.wrap(function () {
                        customer.raw.profile.custom.anonymousList = list;
                    });
                } else {
                    // Handle anonymous list storage for non-authenticated customers
                }

                return list;
            } else {
                anonymousList.push(pid + '|' + qty);

                if (productLineItems.length - 1 === i) {
                    if (anonymousList.length > maxListSize) {
                        anonymousList.splice(0, anonymousList.length - maxListSize);
                    }

                    if (customer && customer.raw && customer.raw.profile && customer.raw.profile.custom) {
                        Transaction.wrap(function () {
                            customer.raw.profile.custom.anonymousList = anonymousList.toString();
                        });
                    } else {
                        // Handle anonymous list storage for non-authenticated customers
                    }
                }
            }
        } else {
            var anonymousListArray = [];
            var pidInList = false;

            if (anonymousListString.includes(',')) {
                anonymousListArray = anonymousListString.split(',');

                if (anonymousListArray.length === maxListSize) {
                    anonymousListArray.splice(0, 1);
                }
            } else {
                anonymousListArray.push(anonymousListString);
            }

            for (var j = 0; j < anonymousListArray.length; j++) {
                var listItem = anonymousListArray[j];
                var listItemPid = getPidOrQty(listItem).pid;
                var listItemQty = getPidOrQty(listItem).qty;

                if (listItemPid == pid) {
                    listItemQty = qty;
                    pidInList = true;
                    anonymousList.push(listItemPid + '|' + listItemQty);   
                }
            }

            if (!pidInList) {
                anonymousList.push(pid + '|' + qty);
            }
        }
    }
    if (productLineItems && productLineItems.length > 0) {
        anonymousListString = anonymousList.toString();
        if (customer && customer.raw && customer.raw.profile && customer.raw.profile.custom) {
            Transaction.wrap(function () {
                customer.raw.profile.custom.anonymousList = anonymousList.toString();
            });
        } else {
            // Handle anonymous list storage for non-authenticated customers
        }
    }
    if (!empty(anonymousList)) {
        return anonymousList.toString();
    } else {
        return anonymousListString;
    }
}

/**
 * Obtains the anonymous list for a specific customer.
 * @param {dw.customer.Customer} customer - The current customer.
 * @returns {string} - The anonymous list as a string.
 */
function getAnonymousListForCustomer(customer) {
    if (customer && customer.raw && customer.raw.profile && customer.raw.profile.custom) {
        return customer.raw.profile.custom.anonymousList || '';
    } else {
        // Handle anonymous list retrieval for non-authenticated customers
        //return cookieUtils.getCookieAnonymousList();
    }
}

/**
 * Deletes the anonymous list for a specific customer.
 * @param {dw.customer.Customer} customer - The current customer.
 */
function deleteAnonymousListForCustomer(customer) {
    if (customer && customer.raw && customer.raw.profile && customer.raw.profile.custom) {
        Transaction.wrap(function () {
            customer.raw.profile.custom.anonymousList = '';
        });
    } else {
        // Handle anonymous list deletion for non-authenticated customers
        //cookieUtils.deleteAnonymousListCookie();
    }
}

// Helper function to extract PID and quantity from a list item
function getPidOrQty(item) {
    var parts = item.split('|');
    return {
        pid: parts[0],
        qty: parseInt(parts[1], 10)
    };
}

/**
 * Converts the anonymous string into anonymous line items.
 * @param {string} anonymousListString - The anonymous list string.
 * @returns {Array} - The array of anonymous line items.
 */
function convertAnonymousListStringToItems(customer) {
    var anonymousListString = getAnonymousListForCustomer(customer);
    var items = [];
  
    if (!empty(anonymousListString)) {
        var anonymousListArray = anonymousListString.split(",");
      
        anonymousListArray.forEach(function(item) {
            var parts = item.split("|");
          
            if (parts.length === 2) {
                var pid = parts[0];
                var qty = parseInt(parts[1], 10);
              
                items.push({
                    productID: pid,
                    quantityValue: qty
                });
            }
        });
    }
  
    return items;
}

module.exports = {
    updateAnonymousListForCustomer: updateAnonymousListForCustomer,
    getAnonymousListForCustomer: getAnonymousListForCustomer,
    deleteAnonymousListForCustomer: deleteAnonymousListForCustomer,
    convertAnonymousListStringToItems: convertAnonymousListStringToItems
};
