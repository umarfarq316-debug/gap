'use strict';
var Pipeline = require('dw/system/Pipeline');
var Logger = require('dw/system/Logger');
var System = require('dw/system/System');
var Pipelet = require('dw/system/Pipelet');

var HashMap = require('dw/util/HashMap');
var StringUtils = require('dw/util/StringUtils');
var File = require('dw/io/File');
var FileWriter = require('dw/io/FileWriter');
var FileReader = require('dw/io/FileReader');
var ArrayList = require('dw/util/ArrayList');
var XMLStreamConstants = require('dw/io/XMLStreamConstants');
var XMLStreamReader = require('dw/io/XMLStreamReader');
var CSVStreamWriter = require('dw/io/CSVStreamWriter');
var PromotionMgr = require('dw/campaign/PromotionMgr');
var Calendar = require('dw/util/Calendar');
var promotionRuleText: dw.util.ArrayList;
var promotionDiscountText: dw.util.ArrayList;
var promotionTagsText: dw.util.ArrayList;
var promotionsMap: dw.util.HashMap;
var promotionCustomTagsText: dw.util.ArrayList;


var GapImpexConstants = require('./PromoDataConstants');
/**
 * Venus Promotions Processing will happen in 5 steps
 *
 *  1 - From Promotion XML - what all tags need to processed add all of them to processPromotionElements.
 *  2 - Fetch active Promotions
 *  3 - export Promotions from BM using SFCC Pipeline.
 *  4 - Read exported Promotions and prepare data object.
 *  5 - write data to csv
 *
 * @param pdict
 * @returns
 */
function execute(pdict) {
	/**
	 * Step-1 : add Promotion XSD element names which needed to be processed.
	 */
	processPromotionElements();
	/***
	 * Step-2 : fetch active promotions for processing.
	 */
	promotionsMap = new HashMap();
	//Get only the Active Promotions
	var allPromotions = PromotionMgr.getActivePromotions().getPromotions().iterator();
	var SitePrefsHelper = require('./SitePrefsHelper');
	var brand = pdict.brand;
	if (!brand) {
		brand = "gap";
	}
	SitePrefsHelper.setPrefix(brand);
	var customPromotions = SitePrefsHelper.getPreference('filterPromotions');
	var filterPromotionsList: Array = new ArrayList();
	if (customPromotions) {
		var promoJSON = JSON.parse(customPromotions);
		if (promoJSON && promoJSON.filterPromotions) {
			filterPromotionsList = promoJSON.filterPromotions;
		}
	}
	// GEU-4056 Filter promotions
	while (allPromotions.hasNext()) {
		var promotion = allPromotions.next();
		if (filterPromotionsList && filterPromotionsList.indexOf(promotion.ID) >= 0) {
			continue;
		} else {
			promotionsMap.put(promotion.ID, promotion);
		}
	}
	/**
	 * Step-3 : Export Promotions
	 */
	var promotionExportPath = pdict.promotionExportFolder + File.SEPARATOR + pdict.promotionFileName;
	var venusExportPath = pdict.venusExportFolder + File.SEPARATOR + pdict.venusFileName + "_" + StringUtils.formatCalendar(System.getCalendar(), GapImpexConstants.DATE_SUFFIX_FORMAT) + ".csv";

	/**
	 * Step-4 : Read Promotion XML. Each Promotion details will be added to Map. Finally it is list  of Promotions Map.
	 */
	var promotionDataList = fetchPromotionXMLData(promotionExportPath);
	/**
	 * Write to CSV.
	 */
	writePromotion(promotionDataList, venusExportPath, pdict.venusExportFolder);

}

function fetchPromotionXMLData(exportPath) {
	var promotionDataList = new dw.util.ArrayList();
	var sourceFile = new File(File.IMPEX + "/src" + exportPath);

	if (!sourceFile.exists()) {
		Logger.error("ERROR:File not found");
		return false;
	}

	var fileReader = null;
	var xmlReader = null;
	try {
		fileReader = new FileReader(sourceFile);
		xmlReader = new XMLStreamReader(fileReader);

		//Map store PromoID and its Numeric value
		var promoMap = new HashMap();

		while (xmlReader.hasNext()) {
			var localName = "";

			try {
				xmlReader.next();
				if (xmlReader.getEventType() === XMLStreamConstants.START_ELEMENT) {
					localName = xmlReader.getLocalName();
					if (localName && localName.equalsIgnoreCase("promotion")) {
						var promoID = xmlReader.getAttributeValue(0);
						if (promotionsMap.containsKey(promoID)) {
							Logger.info(" processing Promotion is started " + promoID);
							var promotionData = processPromotionElement(xmlReader);
							var promoObj = promotionsMap.get(promoID);
							if (promoObj.getLastModified()) {
								var calendar = new Calendar(promoObj.getLastModified());
								var formattedDate = StringUtils.formatCalendar(calendar, GapImpexConstants.DATE_FORMAT);
								promotionData.put("lastModifiedDate", formattedDate);
							}

							promotionDataList.add(promotionData);
							Logger.info(" processing Promotion is Completed " + promoID);
						}
					}
				}
			} catch (error) {
				Logger.error(" error while processing Venus Promotion Export " + error);
			}
		}
	} catch (e) {
		Logger.error("fetchPromotionXMLData " + e);
	} finally {
		if (xmlReader) {
			xmlReader.close();
		}
		if (fileReader) {
			fileReader.close();
		}

	}
	return promotionDataList;
}
function processPromotionElement(xmlReader) {
	var promoMap = new HashMap();
	var promoID;
	var endElement = false;
	try {
		promoID = xmlReader.getAttributeValue(0);
		promoMap.put("promoID", promoID);
		var localName;

		while (xmlReader.hasNext()) {
			endElement = false;
			xmlReader.next();
			switch (xmlReader.getEventType()) {
				case XMLStreamConstants.START_ELEMENT:
					localName = xmlReader.getLocalName();
					var content;

					if (localName && promotionRuleText.contains(localName)) {
						processPromotionRules(xmlReader, promoID, promoMap);
					} if (localName && promotionTagsText.contains(localName) && xmlReader.hasNext()) {
						var langVal;
						try {
							langVal = xmlReader.getAttributeValue(0);
						} catch (error) {
							Logger.debug(" error while fetching attribute " + error);
						}
						xmlReader.next();
						if (localName == "details") {
							var promoID = promoMap.get("promoID");
							content = PromotionMgr.getPromotion(promoID).getDetails().markup.replace(/\r?\n/g, " ");
						} else {
							content = xmlReader.getText();
						}
						if (!langVal || langVal.equalsIgnoreCase("x-default")) {
							promoMap.put(localName, content);
						}
					}
					if (localName && promotionCustomTagsText.contains(localName)&& xmlReader.hasNext()) {

						var customAttrId="";
						try {
							customAttrId = xmlReader.getAttributeValue(0);
						} catch (error) {
							Logger.debug(" error while fetching attribute " + error);
						}

						xmlReader.next();
						var content = xmlReader.getText();
						if (!customAttrId || customAttrId.equalsIgnoreCase("awardID")) {

							promoMap.put("awardID", content);
						}

					}
					break;
				case XMLStreamConstants.END_ELEMENT:
					localName = xmlReader.getLocalName();
					if (localName && localName.equalsIgnoreCase("promotion")) {
						endElement = true;
						break;
					}
			}
			if (endElement) {
				break;
			}
		}
	} catch (error) {
		if (promoID) {
			Logger.error("ExportVenusPromotions.processPromotionElement error while processing promotion element for promotion id " + promoID + " error is " + error);
		} else {
			Logger.error("ExportVenusPromotions.processPromotionElement error while processing promotion element error is " + error);
		}
	}
	return promoMap;
}
function processPromotionRules(xmlReader, promoID, promoMap) {

	try {
		var localName = xmlReader.getLocalName();
		if (localName) {
			switch (localName) {
				case "product-promotion-rule":
					var prodDiscount = getDiscount(xmlReader, promoID);
					promoMap.put("awrdName", "Product Discount");
					promoMap.put("discount", prodDiscount);

					break;

				case "order-promotion-rule":
					var orderDiscount = getDiscount(xmlReader, promoID);
					promoMap.put("awrdName", "Order Discount");
					promoMap.put("discount", orderDiscount);
					break;

				case "shipping-promotion-rule":
					var shipDiscount = getDiscount(xmlReader, promoID);
					promoMap.put("awrdName", "Shipping Discount");
					promoMap.put("discount", shipDiscount);
					break;
			}
		}
	} catch (error) {
		Logger.error("ExportVenusPromotions.processPromotionRules() Error while processing Promotion Rule for promotion" + promoID + " error is " + error);
	}
}
function getDiscount(xmlReader, promotionID) {
	try {
		var content = "";
		while (xmlReader.hasNext()) {
			content = "";
			var localName;
			xmlReader.next();
			if (xmlReader.getEventType() == XMLStreamConstants.START_ELEMENT) {
				localName = xmlReader.getLocalName();
			}
			if (localName) {
				switch (localName) {

					case "percentage":
						xmlReader.next();
						content = xmlReader.getText();
						break;

					case "amount":
						xmlReader.next();
						content = xmlReader.getText();
						break;
				}
			}
			if (content) {
				break;
			}
		}
	} catch (error) {
		Logger.error(".ExportVenusPromotions():getDiscount error while processing Discount for Promotion ID" + promotionID + " error is " + error);
	}
	return content;
}

/**
 * add Promotion Elements to individual lists, which will be used during XML reading.
 * When XML reading line by line element , element name will be checked with processPromotionElements lists,
 * if name exist in these lists and  xmlReader.getLocalName matching then particular element will be processed.
 * @returns
 */
function processPromotionElements() {
	//all Promotion rules be processed while checking localName
	promotionRuleText = new dw.util.ArrayList();
	promotionRuleText.add("product-promotion-rule");
	promotionRuleText.add("order-promotion-rule");
	promotionRuleText.add("shipping-promotion-rule");
	//Promotion elements will be processed
	promotionTagsText = new dw.util.ArrayList();
	promotionTagsText.add("callout-msg");
	promotionTagsText.add("details");
	promotionTagsText.add("name");
	//Promotion discount text
	promotionDiscountText = new dw.util.ArrayList();
	promotionDiscountText.add("percentage");
	promotionDiscountText.add("amount");
	//Promotion custom attributes
	promotionCustomTagsText = new dw.util.ArrayList();
	promotionCustomTagsText.add("custom-attribute");
}

function writePromotion(promotionDetailsList, venusExportPath, folderPath) {
	try {
		var csvFile = new File(File.IMPEX + "/src" + venusExportPath);
		if (!new File(File.IMPEX + "/src" + folderPath).exists()) {
			new File(File.IMPEX + "/src" + folderPath).mkdirs();
		}

		csvFile.createNewFile();

		var fileWriter = new FileWriter(csvFile, GapImpexConstants.UTF_FILE_ENCODING);
		var csvWriter = new CSVStreamWriter(fileWriter);

		// Write header
		csvWriter.writeNext(GapImpexConstants.VENUS_HEADINGS);
        var promoMap;
		for each(promoMap in promotionDetailsList){
			try{
				var line = [];
				//1.AWRD_NM
				var awrdName = promoMap.get("awrdName");
				line.push(awrdName);

				//2. EC_PMOTN_ID or EC_AWRD_ID
				//line.push(promoMap.get("promoID"));
				line.push(promoMap.get("awardID"));

				//3. PMOTN_MKT_NM or AWRD_DESC
				line.push(promoMap.get("name"));

				//4. PMOTN_MKT_DESC or AWRD_TYP_DESC
				line.push(promoMap.get("details"));

				//5.AWRD_VAL_AMT
				line.push(promoMap.get("discount"));

				//6.AWRD_CALC_LVL_NM : keeping same as AWRD_NM
				line.push(awrdName);

				//7.AWRD_LST_UPDT_PST_DTTM
				line.push(promoMap.get("lastModifiedDate"));

				//8.AWRD_CALC_LVL_ID
				line.push("");

				//9.AWRD_TYP_ID
				line.push("");

				csvWriter.writeNext(line);

			}catch(error) {
				Logger.error("Error while writing to file " + error);
			}
		}
	} finally {
		if (csvWriter != null) {
			csvWriter.close();
		}
		if (fileWriter != null) {
			fileWriter.close();
		}
	}
}
exports.execute = execute;