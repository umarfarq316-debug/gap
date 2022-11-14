'use strict';

var System = require('dw/system/System');
var Site = require('dw/system/Site');
var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');
var Pipelet = require('dw/system/Pipelet');
var PromotionMgr = require('dw/campaign/PromotionMgr');
var Promotion = require('dw/campaign/Promotion');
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
    
    var promotionsMap = new dw.util.HashMap();
    var campaigns = PromotionMgr.getCampaigns().iterator();

    // Prepare a map between promotion and assigned campaigns list
    while (campaigns.hasNext()) {
        var campaign = campaigns.next();
        var campPromotions = campaign.getPromotions().iterator();
        
        while (campPromotions.hasNext()) {
            var promotion = campPromotions.next();
            
            // Only interested in enabled campaigns
            if (campaign.isEnabled()) {
                var promCampaigns = promotionsMap.get(promotion.ID);
                if (promCampaigns == null) {
                    promCampaigns = new HashSet();
                }
                promCampaigns.add(campaign);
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
            var promCampaigns = promotionsMap.get(promotion.ID);
            writePromotion(csvWriter, promotion, promCampaigns);
            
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
    
    // EC_PMOTN_ID
    var promotionID = promotion.ID;
    line.push(promotionID);
    
    // PMOTN_MKT_NM
    line.push(promotion.getName() && promotion.getName().length > 40 ? promotion.getName().substring(0,40) : (promotion.getName() !== null ? promotion.getName() : ''));
    
    // PMOTN_MKT_DESC
    var details = "";
    if (promotion.getDetails() != null) {
        details = promotion.getDetails().toString();
    }
    line.push(details);
    
    // If all campaigns are continuous, use default values
    var startDate = GapImpexConstants.DEFAULT_START_DATE; 
    var endDate = GapImpexConstants.DEFAULT_END_DATE;

    // Check schedule of each campaign having the promotion assigned
    if (campaigns != null) {
        var campIt = campaigns.iterator();
        var now = new Calendar();
        var earliestStartDate = null;
        var latestEndDate = null;
        
        while (campIt.hasNext()) {
            var campaign = campIt.next();
            
            if (campaign.getStartDate() != null) {
                var cStartDate = new Calendar(campaign.getStartDate());
                if (earliestStartDate == null || cStartDate.before(earliestStartDate)) {
                    earliestStartDate = cStartDate;
                }
            }
            
            if (campaign.getEndDate() != null) {
                var cEndDate = new Calendar(campaign.getEndDate());
                if (latestEndDate == null || cEndDate.after(latestEndDate)) {
                    latestEndDate = cEndDate;
                }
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