/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
/**
* This file contains all WordPress Integration JavaScript functionality
*/

'use strict';

(function ($) {
    /**
    * get the selected period's elements.
    * @param {string} year - year of selected period
    * @param {string} month - month of selected period
    * @returns {string} returns month and year
    */
    function getSelectedPeriodElements(year, month) {
        var yearParam = year;
        var monthParam = month;
        if (yearParam) {
            $('.blog-year-wrapper .blog-year').each(function (i, yearEl) {
                if ($(yearEl).find('a').text() === yearParam) {
                    yearParam = yearEl;

                    if (monthParam) {
                        $(yearEl).nextAll('.blog-month').each(function (j, monthEl) {
                            if ($(monthEl).find('a').text() === monthParam) {
                                monthParam = monthEl;
                            }
                        });
                    }
                }
            });
        }
        yearParam = year;
        monthParam = month;
        return { year, month };
    }

    $(document).ready(function () {
        $('.blog-content-asset').find('[style]').removeAttr('style');
        var WpiController = {
            cache: {},

            // cache elements which will be selected multiple times
            initializeCache: function () {
                WpiController.cache = {
                    blogArticles: $('#blog-articles'),
                    blogCategoryId: $('#blog-category-id'),
                    blogYear: $('#blog-year'),
                    blogMonth: $('#blog-month')
                };
            },

            // initialize the events
            initializeEvents: function () {
                WpiController.loadArticles();
                WpiController.sortArticles();
                WpiController.toggleMonths();
                WpiController.archiveMenuDate();
                $('body').on('click', '#fa-link', function (event) {
                    event.preventDefault();
                    var $temp = $('<input>');
                    $('body').append($temp);
                    $temp.val($('#shareUrl').val()).select();
                    document.execCommand('copy');
                    $temp.remove();
                });
            },

            articlesRequestConfigs: function () {
                var fdid = 0;
                var blogYear = null;
                var blogMonth = null;
                var lastPrintedPeriod = null;
                var isArchive = false;

                // add the category id to the ajax request if it is a category page
                if (WpiController.cache.blogCategoryId.length === 1) {
                    fdid = WpiController.cache.blogCategoryId.val();
                }

                // add the year to the ajax request
                if (WpiController.cache.blogYear.length === 1) {
                    blogYear = WpiController.cache.blogYear.val();
                }
                // add the month to the ajax request
                if (WpiController.cache.blogMonth.length === 1) {
                    blogMonth = WpiController.cache.blogMonth.val();
                }

                // set the call url
                if ($('#blog-archive-title').length === 1) {
                    lastPrintedPeriod = $('.blog-subtitle').last().html().trim();
                    isArchive = true;
                }

                return {
                    fdid: fdid,
                    blogYear: blogYear,
                    blogMonth: blogMonth,
                    lastPrintedPeriod: lastPrintedPeriod,
                    isArchive: isArchive
                };
            },
            // retrieves articles and adds them to the page
            loadArticles: function () {
                WpiController.cache.blogArticles.on('click', '#load-more', function (e) {
                    e.preventDefault();
                    $('body').prepend('<div class="spinner" id="spinner"></div>');
                    $('#wrapper').css({ opacity: '0.4' });

                    var {
                        fdid, blogYear, blogMonth, lastPrintedPeriod, isArchive
                    } = WpiController.articlesRequestConfigs();

                    var callUrl = $(this).attr('href');
                    var excludedArticleID = $(this).data('list');
                    var srule = $('#srule').val();
                    var startFrom = WpiController.cache.blogArticles.find('> article').length;
                    $.ajax({
                        url: callUrl,
                        type: 'GET',
                        data: {
                            start_from: startFrom,
                            fdid: fdid,
                            blog_year: blogYear,
                            blog_month: blogMonth,
                            last_printed_period: lastPrintedPeriod,
                            srule: srule,
                            archive: isArchive,
                            excludedArticleID: excludedArticleID
                        },
                        success: function (response) {
                            $('#load-more').parent().remove();
                            WpiController.cache.blogArticles.append(response);
                            $('#spinner').remove();
                            $('#wrapper').css({ opacity: '1' });
                        }
                    });
                });
            },

            // handle sort option selection
            sortArticles: function () {
                WpiController.cache.blogArticles.on('change', '.js-article-sorting', function (e) {
                    e.preventDefault();
                    $('body').prepend('<div class="spinner" id="spinner"></div>');
                    $('#wrapper').css({ opacity: '0.4' });

                    var {
                        fdid, blogYear, blogMonth, lastPrintedPeriod, isArchive
                    } = WpiController.articlesRequestConfigs();

                    var callUrl = $(this).data('link');

                    var srule = $(this).val();
                    $('#srule').val(srule);
                    var sortSelectTag = $(this);

                    $.ajax({
                        url: callUrl,
                        type: 'GET',
                        data: {
                            start_from: 0,
                            count: WpiController.cache.blogArticles.find('> article').length,
                            fdid: fdid,
                            blog_year: blogYear,
                            blog_month: blogMonth,
                            last_printed_period: lastPrintedPeriod,
                            srule: srule,
                            archive: isArchive
                        },
                        success: function (response) {
                            $('#load-more').parent().remove();
                            WpiController.cache.blogArticles.html(response);
                            WpiController.cache.blogArticles.prepend(sortSelectTag);
                            $('#spinner').remove();
                            $('#wrapper').css({ opacity: '1' });
                        }
                    });
                });
            },
            archiveMenuDate: function () {
                var yearInp = $('#blog-month').val();
                var monthInp = $('#blog-year').val();

                var { month, year } = getSelectedPeriodElements(monthInp, yearInp);

                if (month) {
                    $(month).addClass('date-cheked');
                } else {
                    $(year).addClass('date-cheked');
                }
            },

            toggleMonths: function () {
                $('.js-expand-months').on('click', function (e) {
                    e.preventDefault();

                    $(this).nextAll('.blog-month').each((i, month) => {
                        $(month).toggle();
                    });
                });
            },


            init: function () {
                WpiController.initializeCache();
                WpiController.initializeEvents();
            }
        };

        $('.dropdown-menu a.dropdown-toggle').on('click', function () {
            if (!$(this).next().hasClass('show')) {
                $(this).parents('.dropdown-menu').first().find('.show')
                .removeClass('show');
            }
            var $subMenu = $(this).next('.dropdown-menu');
            $subMenu.toggleClass('show');
            $(this).parents('li.nav-item.dropdown.show').on('hidden.bs.dropdown', function () {
                $('.dropdown-submenu .show').removeClass('show');
            });
            return false;
        });

        WpiController.init();
    });
}(window.jQuery));
