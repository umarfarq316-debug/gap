'use strict';

var System = require('dw/system/System');
var Site = require('dw/system/Site');
var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');
var PromotionMgr = require('dw/campaign/PromotionMgr');
var StringUtils = require('dw/util/StringUtils');
var HashMap = require('dw/util/HashMap');
var HashSet = require('dw/util/HashSet');
var Calendar = require('dw/util/Calendar');
var File = require('dw/io/File');
var FileWriter = require('dw/io/FileWriter');
var CSVStreamWriter = require('dw/io/CSVStreamWriter');

var GapImpexConstants = require('./PromoDataConstants');

function exportPromotions(pdict) {
    var createCSVSuccess = createCSV(pdict);
    return new Status(createCSVSuccess ? Status.OK : Status.ERROR);
}

function createCSV(pdict) {
    if (!pdict.ExportPath) {
        return false;
    }

    var promotionsMap = new HashMap();
    var campaigns = PromotionMgr.getCampaigns().iterator();

    // Prepare a map between promotion and assigned campaigns list
    while (campaigns.hasNext()) {
        var campaign = campaigns.next();
        var campPromotions = campaign.getPromotions().iterator();// all promotion of campaign
        if (campaign.isEnabled()) {
            while (campPromotions.hasNext()) {
                var promotion = campPromotions.next(); 

                // Only interested in enabled campaigns
                    let promCampaigns = promotionsMap.get(promotion.ID);
                    if (promCampaigns == null) {
                        promCampaigns = new HashSet();
                    }
                    promCampaigns.add(campaign);// hash
                    promotionsMap.put(promotion.ID, promCampaigns);
                }
            }
        }

    var exportFolder = new File(GapImpexConstants.FILE_PATH + pdict.ExportPath);
    if (!exportFolder.exists()) {
        exportFolder.mkdirs();
    }
    pdict.SourceFolder = exportFolder.getFullPath();

    var csvFile = new File(exportFolder, 'promotions_' + Site.getCurrent().getID() + '_' + StringUtils.formatCalendar(System.getCalendar(), GapImpexConstants.DATE_SUFFIX_FORMAT) + '.csv');
    csvFile.createNewFile();

    var fileWriter = new FileWriter(csvFile, GapImpexConstants.UTF_FILE_ENCODING);
    var csvWriter = new CSVStreamWriter(fileWriter);

    // Write header
    csvWriter.writeNext(GapImpexConstants.COLUMN_HEADER);

    // Write a line in CSV for each promotion
    try {

    	var allPromotions;
    	// retain the original behavior in UK and filter only in EU
    	if(session.currency.currencyCode == "EUR") {
    		allPromotions = PromotionMgr.getActivePromotions().getPromotions().iterator();
    	} else {
    		allPromotions = PromotionMgr.getPromotions().iterator();
    	}

        while (allPromotions.hasNext()) {

        	var promotion = allPromotions.next();
            let promCampaigns = promotionsMap.get(promotion.ID);
            if(promCampaigns){
                 writePromotion(csvWriter, promotion, promCampaigns);
            }
        }
    } catch ( err ) {
        Logger.error( "Cannot create promotions export csv. Error is: " + err.message + "\n" + err.stack);
        return false;
    } finally {
        if ( csvWriter != null ) {
            csvWriter.close();
        }
        if ( fileWriter != null ) {
            fileWriter.close();
        }
    }
    return true;
}

function writePromotion(csvWriter, promotion, campaigns) {
    var line = [];

    if (!promotion) {
        return;
    }

    if (promotion.ID.includes("TEST") || promotion.ID.includes("test")) {
        return;
    }
     
    // EC_PMOTN_ID
    //var promotionID = promotion.ID;
    var promotionID = promotion.custom.awardID;
    line.push(promotionID);

    // PMOTN_MKT_NM
    line.push(promotion.getName() && promotion.getName().length > 40 ? promotion.getName().substring(0,40) : (promotion.getName() !== null ? promotion.getName() : ''));

    // PMOTN_MKT_DESC
    var details = "";
    if (promotion.getDetails() != null) {
        details = promotion.getDetails().markup ? promotion.getDetails().markup.replace(/\r?\n/g, " ") : "";
    }
    line.push(details);

    // If all campaigns are continuous, use default values
    var startDate = GapImpexConstants.DEFAULT_START_DATE;
    var endDate = GapImpexConstants.DEFAULT_END_DATE;

    // Check schedule of each campaign having the promotion assigned
    if (promotion != null) {
        var earliestStartDate = null;
        var latestEndDate = null;
            if (promotion.getStartDate() != null) {
                var cStartDate = new Calendar(promotion.getStartDate());
                if (earliestStartDate == null || cStartDate.before(earliestStartDate)) {
                    earliestStartDate = cStartDate;
                }
            }

            if (promotion.getEndDate() != null) {
                var cEndDate = new Calendar(promotion.getEndDate());
                if (latestEndDate == null || cEndDate.after(latestEndDate)) {
                    latestEndDate = cEndDate;
                }
            }

        if (earliestStartDate != null) {
            startDate = StringUtils.formatCalendar(earliestStartDate, GapImpexConstants.DATE_FORMAT);
        }

        if (latestEndDate != null) {
            endDate = StringUtils.formatCalendar(latestEndDate, GapImpexConstants.DATE_FORMAT);
        }
    }

    // PMOTN_STRT_PST_DTTM
    line.push(startDate);

    // PMOTN_END_PST_DTTM
    line.push(endDate);

    // PMOTN_CRT_SRC_CD
    line.push(GapImpexConstants.PMOTN_CRT_SRC_CD_VALUE);

    var promotionBrand = "";
    var hasBR = promotion.ID.includes("BR_");
    var hasGAP = promotion.ID.includes("GAP_");

    if (hasBR && hasGAP) {
        promotionBrand = "GAP/BR";  // or 'BR, GAP'
    } else if (hasBR) {
        promotionBrand = "BR";
    } else if (hasGAP) {
        promotionBrand = "GAP";
    }
    
    //BRAND
    line.push(promotionBrand);

    //MARKET
    line.push("JP");

    //CHANNEL
    line.push("ONLINE");

    // Leaving blank as per design
    // LGL_TRM_TXT
    line.push("");
    // PMOTN_CATG_CD
    line.push("");
    // PMOTN_CATG_NM
    line.push("");
    // PMOTN_CATG_DESC
    line.push("");
    // PMOTN_SUBCATG_CD
    line.push("");
    // PMOTN_SUBCATG_NM
    line.push("");
    // PMOTN_SUBCATG_DESC
    line.push("");
    // PMOTN_CD_TYP_NM
    line.push("");
    // PMOTN_CD_TYP_DESC
    line.push("");

    // CUR_ACTV_IND
    // promotion is active if its campaign is active, and the
    // promotion is enabled, and it is scheduled for now
    line.push(promotion.isActive() ? GapImpexConstants.ACTIVE_PROMOTION : GapImpexConstants.INACTIVE_PROMOTION);

    csvWriter.writeNext(line);
}

exports.exportPromotions = exportPromotions;