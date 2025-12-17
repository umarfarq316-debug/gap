'use strict';

var File = require('dw/io/File');

var GapImpexConstants= {
    FILE_ENCODING : "ISO-8859-1",
    UTF_FILE_ENCODING : "UTF-8",
    DEFAULT_START_DATE : "1960-01-01 00:00:00",
    DEFAULT_END_DATE : "2099-12-31 00:00:00",
    ACTIVE_PROMOTION : "Yes",
    INACTIVE_PROMOTION : "No",
    FILE_PATH :  File.IMPEX + '/src/',
    DATE_FORMAT : "yyyy-MM-dd HH:mm:ss",
    DATE_SUFFIX_FORMAT : "yyyyMMddHHmmssSSS",
    PMOTN_CRT_SRC_CD_VALUE : 'GID',
    COLUMN_HEADER : [
        "EC_PMOTN_ID",
        "PMOTN_MKT_NM",
        "PMOTN_MKT_DESC",
        "PMOTN_STRT_PST_DTTM",
        "PMOTN_END_PST_DTTM",
        "PMOTN_CRT_SRC_CD",
        "BRAND",
        "MARKET",
        "CHANNEL",
        "LGL_TRM_TXT",
        "PMOTN_CATG_CD",
        "PMOTN_CATG_NM",
        "PMOTN_CATG_DESC",
        "PMOTN_SUBCATG_CD",
        "PMOTN_SUBCATG_NM",
        "PMOTN_SUBCATG_DESC",
        "PMOTN_CD_TYP_NM",
        "PMOTN_CD_TYP_DESC",
        "CUR_ACTV_IND"
    ],
    VENUS_HEADINGS : [
         "AWRD_NM",	"EC_AWRD_ID",	"AWRD_DESC",	"AWRD_TYP_DESC",	"AWRD_VAL_AMT",	"AWRD_CALC_LVL_NM",	"AWRD_LST_UPDT_PST_DTTM",	"AWRD_CALC_LVL_ID",	"AWRD_TYP_ID" 
                      
    ]
};

module.exports = GapImpexConstants;