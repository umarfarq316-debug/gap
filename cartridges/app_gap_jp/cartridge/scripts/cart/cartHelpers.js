"use strict";
var base = module.superModule;
var Logger = require("dw/system/Logger");
var Resource = require("dw/web/Resource");
var ProductMgr = require("dw/catalog/ProductMgr");
var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
var collections = require("*/cartridge/scripts/util/collections");
var arrayHelper = require("*/cartridge/scripts/util/array");
var Transaction = require("dw/system/Transaction");
var storefrontpreferences = require("*/cartridge/config/preferences.js");
var ContentMgr = require("dw/content/ContentMgr");

function checkStock(product) {
    var perpetual, canBeAdded = false;

    if (!product) {
        Logger.error(Resource.msg("product.not.found"));
        return false;
    }

    //only master product, variation product and product type product are visible on product tile
    var inventoryRecord  = product.availabilityModel.inventoryRecord;
    if (product.online && product.product && product.variant) {
        perpetual = inventoryRecord && inventoryRecord.perpetual;
        canBeAdded = (perpetual || (inventoryRecord ? inventoryRecord.ATS.value : 0) > 0);
    } else if (product.online && (product.master || product.variationGroup)) {
        var inStockVariants = product.variants.toArray().filter(function (variationProduct) {
            return checkStock(variationProduct);
        });
        canBeAdded = inStockVariants.length > 0;
    } else {
        // Logger.error(Resource.msgf("product.offline.or.not.master.variant", "cart", null, product.ID));
    }
    return canBeAdded;
}
base.isProductInStock = function (productID) {
    var ProductMgr = require("dw/catalog/ProductMgr");
    if (!productID) {
        Logger.error(Resource.msg("stock.check.missing.productid", "cart", null));
        return false;
    }
    return checkStock(ProductMgr.getProduct(productID));
};
base.isFlipComingSoon = function (productID) {
    var ProductMgr = require("dw/catalog/ProductMgr");

    if (!productID) {
        Logger.error(Resource.msg("ComingSoon.check.missing.productid", "cart", null));
        return false;
    }
    return checkFlipComingSoon(ProductMgr.getProduct(productID));
};
function checkFlipComingSoon(product) {
    var Site = require('dw/system/Site');
    var today = Site.getCalendar().time;
    var showComingSoonFlag = product.custom.futureProductActualOnlineDate > today ? true : false;
    if (!product) {
        Logger.error(Resource.msg("product.not.found"));
        return false;
    }
    //check online from and change for case/instock/oOS 
    return showComingSoonFlag;
}

base.isComingSoonStartDate = function (productID) {
    var ProductMgr = require("dw/catalog/ProductMgr");

    if (!productID) {
        Logger.error(Resource.msg("ComingSoon.check.missing.productid", "cart", null));
        return false;
    }
    return checkComingSoonStartDate(ProductMgr.getProduct(productID));
};
function checkComingSoonStartDate(product) {
    var status = product.custom.comingSoonStartDate ? product.custom.comingSoonStartDate : "";
    return status;
}

base.isProductComingSoon = function (productID) {
    var ProductMgr = require("dw/catalog/ProductMgr");

    if (!productID) {
        Logger.error(Resource.msg("ComingSoon.check.missing.productid", "cart", null));
        return false;
    }
    return checkComingSoon(ProductMgr.getProduct(productID));
};

function checkComingSoon(product) {
    var Site = require('dw/system/Site');
    var today = Site.getCalendar().time;
    var showComingSoonFlag = product.custom.showComingSoonFlag ? product.custom.showComingSoonFlag: false;
    var isInstock = base.isProductInStock(product.ID);

    if (!product) {
        Logger.error(Resource.msg("product.not.found"));
        return false;
    }
    if (showComingSoonFlag && product.custom.gapIncProductStatus =="APPROVED" && product.onlineFrom < today && product.custom.futureProductActualOnlineDate && product.custom.futureProductActualOnlineDate > today) {
        return true;
    } else if (showComingSoonFlag && product.custom.gapIncProductStatus =="APPROVED" && product.onlineFrom < today && !isInstock) {
        return true;
    }
    return false;
}
base.refineProductsBasedOnStock = function (products) {
    products = products.toArray();
    var refinedProducts = products.filter(function (product) { // filters out the product of the Array that either doesn't have the ATS greater than 0 or invetory is perpetual.
        return checkStock(product);
    });
    return refinedProducts;
};

base.setShippingMethod = function () {
    var BasketMgr = require("dw/order/BasketMgr");
    var ShippingMgr = require("dw/order/ShippingMgr");
    var Transaction = require("dw/system/Transaction");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    var collections = require("*/cartridge/scripts/util/collections");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");

    var currentBasket = BasketMgr.getCurrentBasket();
    if (currentBasket) {
        var isGapProductInBasket = false;
        var isBrProductInBasket = false;
        var productLineItems = currentBasket.productLineItems;
        var allShippingMethods = ShippingMgr.getAllShippingMethods();
        var gapShippingMethod = null;
        var brShippingMethod = null;
        var gapShippingThreshold = null;
        var brShippingThreshold = null;
        var updatedShippingMethod = null;

        collections.forEach(productLineItems, function (productLineItem) {
            if (productLineItem.product.brand === Resource.msg("global.brand.gap", "common", null)) {
                isGapProductInBasket = true;
            }
            if (productLineItem.product.brand === Resource.msg("global.brand.bananarepublic", "common", null)) {
                isBrProductInBasket = true;
            }
        });
        var isMixedCart = isGapProductInBasket && isBrProductInBasket ? true : false;
        var isOnlyGapProductInBasket = isGapProductInBasket && !isBrProductInBasket ? true : false;
        var isOnlyBrProductInBasket = !isGapProductInBasket && isBrProductInBasket ? true : false;
        collections.forEach(allShippingMethods, function (shippingMethod) {
            if (shippingMethod.ID === Resource.msg("global.shippingMethod.gap", "common", null)) {
                gapShippingMethod = shippingMethod;
                gapShippingThreshold = shippingMethod.custom.freeShippingAmount;
            } else if (shippingMethod.ID === Resource.msg("global.shippingMethod.bananarepublic", "common", null)) {
                brShippingMethod = shippingMethod;
                brShippingThreshold = shippingMethod.custom.freeShippingAmount;
            }
        });

        updatedShippingMethod = brandHelper.isGAPBrand() ? gapShippingMethod : brShippingMethod;

        if (isMixedCart) {
            updatedShippingMethod = gapShippingThreshold < brShippingThreshold ? gapShippingMethod : brShippingMethod
        } else {
            if (brandHelper.isGAPBrand() && isOnlyBrProductInBasket) {
                updatedShippingMethod = brShippingMethod;
            } else if (!brandHelper.isGAPBrand() && isOnlyGapProductInBasket) {
                updatedShippingMethod = gapShippingMethod;
            }
        }
        Transaction.wrap(function () {
            currentBasket.getDefaultShipment().setShippingMethod(updatedShippingMethod);
            basketCalculationHelpers.calculateTotals(currentBasket);
        });
    }
};

base.getRenderedCouponsList = function () {
    var HashMap = require("dw/util/HashMap");
    var Template = require("dw/util/Template");

    var preferences = require("*/cartridge/scripts/helpers/preference");
    var object = require("*/cartridge/scripts/util/object");

    var isCRMEnabled = preferences.getBrandValueFromJson("isCRMEnabled");
    var model = new HashMap();
    var currentCustomer = session.customer;
    var isCRMCustomer = currentCustomer.authenticated && currentCustomer.profile
        ? object.getAttributeValue(currentCustomer.profile, "isCRMCustomer") : false;

    model.rewards = [];
    model.isCRMCustomer = isCRMCustomer;

    if (isCRMEnabled && isCRMCustomer) {
        var MarigoldCouponsList = require("*/cartridge/scripts/helpers/marigoldCouponsList");

        var CouponListModel = new MarigoldCouponsList();
        var sortedCoupons = CouponListModel.getSortedCouponList();

        model.CouponListModel = CouponListModel;
        model.rewards = sortedCoupons.filter(function (reward) {
            return reward.active && !reward.inStore;
        });
    }

    return new Template("cart/components/cartCoupons").render(model).text;
};
/**
 * Sets a flag to exclude the quantity for a product line item matching the provided UUID.  When
 * updating a quantity for an already existing line item, we want to exclude the line item's
 * quantity and use the updated quantity instead.
 * @param {string} selectedUuid - Line item UUID to exclude
 * @param {string} itemUuid - Line item in-process to consider for exclusion
 * @return {boolean} - Whether to include the line item's quantity
 */
function excludeUuid(selectedUuid, itemUuid) {
    return selectedUuid
        ? itemUuid !== selectedUuid
        : true;
}
/**
 * Calculate the quantities for any existing instance of a product, either as a single line item
 * with the same or different options, as well as inclusion in product bundles.  Providing an
 * optional "uuid" parameter, typically when updating the quantity in the Cart, will exclude the
 * quantity for the matching line item, as the updated quantity will be used instead.  "uuid" is not
 * used when adding a product to the Cart.
 *
 * @param {string} productId - ID of product to be added or updated
 * @param {dw.util.Collection<dw.order.ProductLineItem>} lineItems - Cart product line items
 * @param {string} [uuid] - When provided, excludes the quantity for the matching line item
 * @return {number} - Total quantity of all instances of requested product in the Cart and being
 *     requested
 */
function getQtyAlreadyInCart(productId, lineItems, uuid) {
    var qtyAlreadyInCart = 0;

    collections.forEach(lineItems, function (item) {
        if (item.bundledProductLineItems.length) {
            collections.forEach(item.bundledProductLineItems, function (bundleItem) {
                if (bundleItem.productID === productId && excludeUuid(uuid, bundleItem.UUID)) {
                    qtyAlreadyInCart += bundleItem.quantityValue;
                }
            });
        } else if (item.productID === productId && excludeUuid(uuid, item.UUID)) {
            qtyAlreadyInCart += item.quantityValue;
        }
    });
    return qtyAlreadyInCart;
}
/**
 * Check if the bundled product can be added to the cart
 * @param {string[]} childProducts - the products' sub-products
 * @param {dw.util.Collection<dw.order.ProductLineItem>} productLineItems - Collection of the Cart's
 *     product line items
 * @param {number} quantity - the number of products to the cart
 * @return {boolean} - return true if the bundled product can be added
 */
function checkBundledProductCanBeAdded(childProducts, productLineItems, quantity) {
    var atsValueByChildPid = {};
    var totalQtyRequested = 0;
    var canBeAdded = false;

    childProducts.forEach(function (childProduct) {
        var apiChildProduct = ProductMgr.getProduct(childProduct.pid);
        atsValueByChildPid[childProduct.pid] =
            apiChildProduct.availabilityModel.inventoryRecord.ATS.value;
    });

    canBeAdded = childProducts.every(function (childProduct) {
        var bundleQuantity = quantity;
        var itemQuantity = bundleQuantity * childProduct.quantity;
        var childPid = childProduct.pid;
        totalQtyRequested = itemQuantity + getQtyAlreadyInCart(childPid, productLineItems);
        return totalQtyRequested <= atsValueByChildPid[childPid];
    });

    return canBeAdded;
}

/**
 * Checks maximum single product can be added to cart.
 * @param {Object} pidsObj - contains product set Object
 * @param {Object} productId - contains product ID
 * @param {dw.order.Basket} currentBasket - the target Basket object
 * @param {Object} req - Request Object
 * @returns {Object} object data representing what needs to be added to basket
 */
base.validateProductLimit = function (pidsObj, productId, currentBasket, req, maxQtyAllowedToPurchaseSiteLevel) {
    var maxQtyAllowedToPurchaseSiteLevel = storefrontpreferences.maxOrderQty ? storefrontpreferences.maxOrderQty : null;
    var apiContent = ContentMgr.getContent("purchase_limit_msg");
    var purchaseLimitMsg = ((!empty(apiContent) && apiContent.custom.body) ? apiContent.custom.body.source :"");
    var result = {
        error: false
    };
    try {
        if (!pidsObj) {
            var prodQtyInBasket = 0;
            var productObj = ProductMgr.getProduct(productId);
            collections.forEach(currentBasket.productLineItems, function (lineItem) {
                if (lineItem.productID === productId) {
                    prodQtyInBasket = lineItem.quantity.value;
                }
            });
            var isPLEnabled = storefrontpreferences.enablePurchaseLimit;
            var master_product = !productObj.isMaster() ? ProductMgr.getProduct(productObj.masterProduct.ID) : null;
            
            var clicks = session.getClickStream().getClicks();
            var route;
            for (var i = clicks.length -1; i >= 0; i--) {
                var pipelineName = clicks[i].pipelineName;
                if (pipelineName == "Cart-UpdateQuantity") {
                    var route = pipelineName;
                    break;
                }
            }

            if (isPLEnabled && "maxOrderQuantity" in master_product.custom && !empty(master_product.custom.maxOrderQuantity && master_product.custom.maxOrderQuantity > 0)) {
                var pliLimit = master_product.custom.maxOrderQuantity ? master_product.custom.maxOrderQuantity : null; // eslint-disable-line no-prototype-builtins
                var newQuantity;
                if (req.form.quantity) {
                    newQuantity = prodQtyInBasket + parseInt(req.form.quantity, 10);
                } else if (route = "Cart-UpdateQuantity") {
                    newQuantity = prodQtyInBasket;
                } else {
                    newQuantity = prodQtyInBasket + 1; // by default 1 quantity of a product is added in one request from cart page
                }
                if (pliLimit && (newQuantity) > pliLimit) {
                    result = {
                        error: true,
                        pliLimit: pliLimit,
                        message: purchaseLimitMsg
                    };
                }
            } else {
                return result;
            }
        }
    } catch (e) {
        result = {
            error: false
        };
    }
    return result;
};

/**
 * Find all line items that contain the product specified.  A product can appear in different line
 * items that have different option selections or in product bundles.
 *
 * @param {string} productId - Product ID to match
 * @param {dw.util.Collection<dw.order.ProductLineItem>} productLineItems - Collection of the Cart's
 *     product line items
 * @return {Object} properties includes,
 *                  matchingProducts - collection of matching products
 *                  uuid - string value for the last product line item
 * @return {dw.order.ProductLineItem[]} - Filtered list of product line items matching productId
 */
function getMatchingProducts(productId, productLineItems) {
    var matchingProducts = [];
    var uuid;
    collections.forEach(productLineItems, function (item) {
        if (item.productID === productId) {
            matchingProducts.push(item);
            uuid = item.UUID;
        }
    });
    return {
        matchingProducts: matchingProducts,
        uuid: uuid
    };
}
/**
 * Determines whether provided Bundle items are in the list of submitted bundle item IDs
 *
 * @param {dw.util.Collection<dw.order.ProductLineItem>} productLineItems - Bundle item IDs
 *     currently in the Cart
 * @param {string[]} childProducts - List of bundle items for the submitted Bundle under
 *     consideration
 * @return {boolean} - Whether provided Bundle items are in the list of submitted bundle item IDs
 */
function allBundleItemsSame(productLineItems, childProducts) {
    return collections.every(productLineItems, function (item) {
        return arrayHelper.find(childProducts, function (childProduct) {
            return item.productID === childProduct.pid;
        });
    });
}

/**
 * Determines whether a product's current options are the same as those just selected
 *
 * @param {dw.util.Collection} existingOptions - Options currently associated with this product
 * @param {SelectedOption[]} selectedOptions - Product options just selected
 * @return {boolean} - Whether a product's current options are the same as those just selected
 */
function hasSameOptions(existingOptions, selectedOptions) {
    var selected = {};
    for (var i = 0, j = selectedOptions.length; i < j; i++) {
        selected[selectedOptions[i].optionId] = selectedOptions[i].selectedValueId;
    }
    return collections.every(existingOptions, function (option) {
        return option.optionValueID === selected[option.optionID];
    });
}
/**
 * Filter all the product line items matching productId and
 * has the same bundled items or options in the cart
 * @param {dw.catalog.Product} product - Product object
 * @param {string} productId - Product ID to match
 * @param {dw.util.Collection<dw.order.ProductLineItem>} productLineItems - Collection of the Cart's
 *     product line items
 * @param {string[]} childProducts - the products' sub-products
 * @param {SelectedOption[]} options - product options
 * @return {dw.order.ProductLineItem[]} - Filtered all the product line item matching productId and
 *     has the same bundled items or options
 */
function getExistingProductLineItemsInCart(product, productId, productLineItems, childProducts, options) {
    var matchingProductsObj = getMatchingProducts(productId, productLineItems);
    var matchingProducts = matchingProductsObj.matchingProducts;
    var productLineItemsInCart = matchingProducts.filter(function (matchingProduct) {
        return product.bundle
            ? allBundleItemsSame(matchingProduct.bundledProductLineItems, childProducts)
            : hasSameOptions(matchingProduct.optionProductLineItems, options || []);
    });

    return productLineItemsInCart;
}

/**
 * Filter the product line item matching productId and
 * has the same bundled items or options in the cart
 * @param {dw.catalog.Product} product - Product object
 * @param {string} productId - Product ID to match
 * @param {dw.util.Collection<dw.order.ProductLineItem>} productLineItems - Collection of the Cart's
 *     product line items
 * @param {string[]} childProducts - the products' sub-products
 * @param {SelectedOption[]} options - product options
 * @return {dw.order.ProductLineItem} - get the first product line item matching productId and
 *     has the same bundled items or options
 */
function getExistingProductLineItemInCart(product, productId, productLineItems, childProducts, options) {
    return getExistingProductLineItemsInCart(product, productId, productLineItems, childProducts, options)[0];
}

/**
 * Replaces Bundle master product items with their selected variants
 *
 * @param {dw.order.ProductLineItem} apiLineItem - Cart line item containing Bundle
 * @param {string[]} childProducts - List of bundle product item ID's with chosen product variant
 *     ID's
 */
function updateBundleProducts(apiLineItem, childProducts) {
    var bundle = apiLineItem.product;
    var bundleProducts = bundle.getBundledProducts();
    var bundlePids = collections.map(bundleProducts, function (product) { return product.ID; });
    var selectedProducts = childProducts.filter(function (product) {
        return bundlePids.indexOf(product.pid) === -1;
    });
    var bundleLineItems = apiLineItem.getBundledProductLineItems();

    selectedProducts.forEach(function (product) {
        var variant = ProductMgr.getProduct(product.pid);

        collections.forEach(bundleLineItems, function (item) {
            if (item.productID === variant.masterProduct.ID) {
                item.replaceProduct(variant);
            }
        });
    });
}

/**
 * Adds a line item for this product to the Cart
 *
 * @param {dw.order.Basket} currentBasket -
 * @param {dw.catalog.Product} product -
 * @param {number} quantity - Quantity to add
 * @param {string[]}  childProducts - the products' sub-products
 * @param {dw.catalog.ProductOptionModel} optionModel - the product's option model
 * @param {dw.order.Shipment} defaultShipment - the cart's default shipment method
 * @return {dw.order.ProductLineItem} - The added product line item
 */
function addLineItem(
    currentBasket,
    product,
    quantity,
    childProducts,
    optionModel,
    defaultShipment
) {
    var productLineItem = currentBasket.createProductLineItem(
        product,
        optionModel,
        defaultShipment
    );

    if (product.bundle && childProducts.length) {
        updateBundleProducts(productLineItem, childProducts);
    }

    productLineItem.setQuantityValue(quantity);

    return productLineItem;
}

/**
 * Adds a product to the cart. If the product is already in the cart it increases the quantity of
 * that product.
 * @param {dw.order.Basket} currentBasket - Current users's basket
 * @param {string} productId - the productId of the product being added to the cart
 * @param {number} quantity - the number of products to the cart
 * @param {string[]} childProducts - the products' sub-products
 * @param {SelectedOption[]} options - product options
 *  @return {Object} returns an error object
 */
base.addProductToCart = function (currentBasket, productId, quantity, childProducts, options, cid) {
    var availableToSell;
    var defaultShipment = currentBasket.defaultShipment;
    var perpetual;
    var product = ProductMgr.getProduct(productId);
    var productInCart;
    var productLineItems = currentBasket.productLineItems;
    var productQuantityInCart;
    var quantityToSet;
    var optionModel = productHelper.getCurrentOptionModel(product.optionModel, options);
    var result = {
        error: false,
        message: Resource.msg("text.alert.addedtobasket", "product", null)
    };

    var totalQtyRequested = 0;
    var canBeAdded = false;

    if (product.bundle) {
        canBeAdded = checkBundledProductCanBeAdded(childProducts, productLineItems, quantity);
    } else {
        totalQtyRequested = quantity + getQtyAlreadyInCart(productId, productLineItems);
        perpetual = product.availabilityModel.inventoryRecord.perpetual;
        canBeAdded =
            (perpetual
            || totalQtyRequested <= product.availabilityModel.inventoryRecord.ATS.value);
    }

    if (!canBeAdded) {
        result.error = true;
        result.message = Resource.msgf(
            "error.alert.selected.quantity.cannot.be.added.for",
            "product",
            null,
            product.availabilityModel.inventoryRecord.ATS.value,
            product.name
        );
        return result;
    }

    productInCart = getExistingProductLineItemInCart(
        product, productId, productLineItems, childProducts, options);

    if (productInCart) {
        productQuantityInCart = productInCart.quantity.value;
        quantityToSet = quantity ? quantity + productQuantityInCart : productQuantityInCart + 1;
        availableToSell = productInCart.product.availabilityModel.inventoryRecord.ATS.value;

        if (availableToSell >= quantityToSet || perpetual) {
            productInCart.setQuantityValue(quantityToSet);
            result.uuid = productInCart.UUID;
        } else {
            result.error = true;
            result.message = availableToSell === productQuantityInCart
                ? Resource.msg("error.alert.max.quantity.in.cart", "product", null)
                : Resource.msg("error.alert.selected.quantity.cannot.be.added", "product", null);
        }
    } else {
        var productLineItem;
        productLineItem = addLineItem(
            currentBasket,
            product,
            quantity,
            childProducts,
            optionModel,
            defaultShipment
        );
        if (productLineItem.categoryID === null) {
            var categoryID = cid;
            if (empty(categoryID) || categoryID === null || categoryID === "null") {            
                var prod = productLineItem.getProduct();
                var variantGroups = prod.getVariationModel().getVariationGroups();
                for (let j=0; j < variantGroups.length; j++) {
                    var variantGroup = variantGroups[j];
                    for (let i =0; i < variantGroup.variants.length; i++) {
                        var variantProd = variantGroup.variants[i];
                        if (variantProd.ID === product.ID) {
                            categoryID = !empty(variantGroup.getPrimaryCategory()) ? variantGroup.getPrimaryCategory().ID : variantGroup.categories[0].ID;
                            break;
                        }
                    }
                }
            }
            Transaction.wrap(function () {
                productLineItem.setCategoryID(categoryID);    
            });          
        } 
        result.uuid = productLineItem.UUID;
    }
    
    return result;
};

/**
 * Remove any invalid coupon line items from the basket and set a flag on the viewData to inform
 * the user that a coupon was removed due to being invalid.
 * @param {dw.order.Basket} currentBasket - The current basket
 * @param {Object} viewData - The view data object
 */
base.removeInvalidCouponLineItem = function (currentBasket, viewData) {
    viewData.customerRedemptionLimitExceeded = false;
    collections.find(currentBasket.couponLineItems, function (couponLineItem) {
        if (!couponLineItem.valid) {
            if (couponLineItem.statusCode === "CUSTOMER_REDEMPTION_LIMIT_EXCEEDED") {
                viewData.customerRedemptionLimitExceeded = true;
            }
            Transaction.wrap(function () {
                currentBasket.removeCouponLineItem(couponLineItem);
                session.custom.couponLineItemValid = false;
            });
        }
    });
};

/**
 * Sync shipments to match per-line fulfillment:
 * - All PLIs with custom.fulfillmentType === 'pickup' go to the "pickup" shipment (ID: 'pickup')
 * - All other PLIs stay on default shipment
 * - Pickup shipment uses shipping method "express"
 * - Default shipment shipping method is ensured but NOT overridden with brand logic here
 */
base.syncShipmentsForBopis = function (basket) {

    if (!basket) return;
    var collections    = require('*/cartridge/scripts/util/collections');
    var shippingHelper = require('*/cartridge/scripts/checkout/shippingHelpers');
    var StoreMgr       = require('dw/catalog/StoreMgr');
    var Transaction    = require('dw/system/Transaction');

    var EXPRESS_METHOD_ID  = 'express';   // BM shipping method id
    var PICKUP_SHIPMENT_ID = 'pickup';    // internal id for pickup shipment (mixed case)

    function getBopisFlags(basket) {
        if (!basket) return { purePickup: false, mixed: false, pureShip: true };

        var ship = 0;
        var pick = 0;

        collections.forEach(basket.getAllProductLineItems(), function (pli) {
            var ft = (pli.custom && String(pli.custom.fulfillmentType)) || 'ship';
            if (ft === 'pickup') pick++;
            else ship++;
        });

        return {
            purePickup: pick > 0 && ship === 0,
            mixed     : pick > 0 && ship > 0,
            pureShip  : pick === 0
        };
    }

    function findOrCreateShipment(basket, id) {
        var list = basket.getShipments().toArray();
        for (var i = 0; i < list.length; i++) {
            if (list[i].ID === id) return list[i];
        }
        return basket.createShipment(id);
    }

    function setStoreAddressOnShipment(shipment, storeId) {
        if (!storeId) return;
        var store = StoreMgr.getStore(String(storeId));
        if (!store) return;

        var addr = shipment.shippingAddress || shipment.createShippingAddress();
        addr.setFirstName(shipment && shipment.shippingAddress && "firstName" in shipment.shippingAddress ? shipment.shippingAddress.firstName : store.name);
        addr.setLastName(shipment && shipment.shippingAddress && "lastName" in shipment.shippingAddress ? shipment.shippingAddress.lastName: "");
        addr.setAddress1(store.address1 || '');
        addr.setAddress2(store.address2 || '');
        addr.setCity(store.city || '');
        addr.setPostalCode(store.postalCode || '');
        addr.setStateCode(store.stateCode || '');
        addr.setCountryCode(store.countryCode || 'JP');
        addr.setPhone(store.phone || '');
    }

    

    Transaction.wrap(function () {
        var allPLIs = basket.getAllProductLineItems().toArray();
        if (allPLIs.length === 0) return;

        var defaultShipment = basket.getDefaultShipment();
        var flags = getBopisFlags(basket);
        var storeId = basket.getDefaultShipment() && basket.getDefaultShipment().custom.fromStoreId;

        // --- PURE SHIP: move everything to default & remove pickup shipment ---
        if (flags.pureShip) {
            var shipments = basket.getShipments().toArray();
            var pickupShipment = null;

            for (var i = 0; i < shipments.length; i++) {
                if (shipments[i].ID === PICKUP_SHIPMENT_ID) {
                    pickupShipment = shipments[i];
                    break;
                }
            }
            for (var j = 0; j < allPLIs.length; j++) {
                allPLIs[j].setShipment(defaultShipment);
            }
            shippingHelper.ensureShipmentHasMethod(defaultShipment);
            if (pickupShipment) {
                basket.removeShipment(pickupShipment);
            }
            return;
        }

        // --- PURE PICKUP: keep ONE shipment = default, change method to express ---
        if (flags.purePickup) {

            for (var i = 0; i < allPLIs.length; i++) {
                allPLIs[i].setShipment(defaultShipment);
            }

            // 2) FORCE the shipping method on that shipment to "express"
            shippingHelper.selectShippingMethod(defaultShipment, EXPRESS_METHOD_ID);

            // 3) stamp store info + address
            try {
                if (storeId) defaultShipment.custom.fromStoreId = String(storeId);
            } catch (e) {}
            if (storeId) setStoreAddressOnShipment(defaultShipment, storeId);

            // 4) delete any other empty shipments (including an old "pickup" one)
            var shList = basket.getShipments().toArray();
            for (var s = 0; s < shList.length; s++) {
                var sh = shList[s];
                if (!sh.default && sh.productLineItems.length === 0) {
                    basket.removeShipment(sh);
                }
            }
            return;
        }

        // --- MIXED: need two shipments (default + pickup/express) ---
        if (flags.mixed) {
            var pickupPLIs = [];
            var shipPLIs   = [];

            base.setShippingMethod();
            defaultShipment = basket.getDefaultShipment();
            for (var j = 0; j < allPLIs.length; j++) {
                var pli = allPLIs[j];
                var ft  = (pli.custom && String(pli.custom.fulfillmentType)) || 'ship';
                if (ft === 'pickup') pickupPLIs.push(pli);
                else if (ft === 'ship') shipPLIs.push(pli);
            }

            // ensure pickup shipment exists
            var pickupShipment = findOrCreateShipment(basket, PICKUP_SHIPMENT_ID);

            // move pickup lines
            for (var k = 0; k < pickupPLIs.length; k++) {
                pickupPLIs[k].setShipment(pickupShipment);
            }
            //need to set deafalt shipment id again
            shippingHelper.selectShippingMethod(defaultShipment, defaultShipment.shippingMethod.ID);
            // move ship lines to default shipment
            for (var m = 0; m < shipPLIs.length; m++) {
                shipPLIs[m].setShipment(defaultShipment);
            }

            // express on pickup shipment only
            shippingHelper.selectShippingMethod(pickupShipment, EXPRESS_METHOD_ID);

            // store info on pickup shipment
            try {
                if (storeId) pickupShipment.custom.fromStoreId = String(storeId);
            } catch (e2) {}
            if (storeId) setStoreAddressOnShipment(pickupShipment, storeId);
            // if (storeId) setStoreAddressOnShipment(pickupShipment, storeId);
            // make sure default shipment still has a valid method (GAP/BR standard logic)
            shippingHelper.ensureShipmentHasMethod(defaultShipment);

            // clean other empty non-default shipments
            var allShipments = basket.getShipments().toArray();
            for (var x = 0; x < allShipments.length; x++) {
                var s2 = allShipments[x];
                if (!s2.default && s2 !== pickupShipment && s2.productLineItems.length === 0) {
                    basket.removeShipment(s2);
                }
            }
        }
    });
};

module.exports = base;
