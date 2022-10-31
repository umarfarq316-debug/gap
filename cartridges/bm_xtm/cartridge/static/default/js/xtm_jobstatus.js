;(function($, window, undefined) {
    let $grid = $("#xtmJobStatus").bootgrid({
        ajax: true,
        url: DATA_URL.data,
        rowCount: [10, 25, 50, 100],
        formatters: {
            "commands": function(column, row) {
                const isFinished = row.status === 'FINISHED' && (row.activity === 'ACTIVE' ||  row.activity === 'AUTO_ARCHIVED');
                return `
                    <button type="button"
                        class="btn btn-sm btn-outline-dark mr-1 command command-resend ld-over ${isFinished ? '' : 'd-none'}"
                        data-action="reimport"
                        ${isFinished ? '' : 'disabled="disabled"'}
                        data-row-id="${row.id}"
                        data-row-name="${row.name}"
                        >
                        <i class="fa fa-redo"></i>
                        <div class="ld ld-ring ld-spin"></div>
                    </button>

                    <button type="button"
                        class="btn btn-sm btn-outline-info ld-over project-history ${row.projectExist === true ? '' : 'd-none'}"
                        data-action="projectHistory"
                        data-row-id="${row.id}"
                        data-row-name="${row.name}"
                        id="${row.id}">
                        <i class="fa fa-eye"></i>
                        <div class="ld ld-ring ld-spin"></div>
                    </button>

                    <button type="button"
                        class="btn btn-sm btn-outline-danger command command-delete ld-over"
                        data-action="delete"
                        data-row-id="${row.id}"
                        data-row-name="${row.name}"
                        >
                        <i class="fa fa-trash-o"></i>
                        <div class="ld ld-ring ld-spin"></div>
                    </button>
                `;
            },
            "id": function(col, row) {
                return `<span class="m-0" title="${row.id}">${row.id}</span>`;
            },
            "name": function(col, row) {
                return `<span class="m-0" title="${row.name}">${row.name}</span>`;
            },
        },
    }).on("loaded.rs.jquery.bootgrid", function() {
        /* Executes after data is loaded and rendered */
        $grid.find(".command").on("click", function(e) {
            $('#modalConfirm').modal('show', $(this));
        });
        $(".project-history").on("click", function(e) {
            $('#projectHistory').data('projectid', $(this).data('row-id'));
            $('#projectHistory').modal('show');
            
        });
    });

    $('#projectHistory').on('shown.bs.modal', function (e, data) {
        var projectId = $(this).data('projectid');
        var $modalGrid = $("#project-history-table");
        clearTable($modalGrid, projectId);
        
        $.ajax({
            url: DATA_URL.projectHistory,
            type: 'get',
            data: {
            projectId: projectId,
        },  
            success: function (data) {
                var $projectHistory = $('#projectHistory');
                var $projectHistoryTable = $('#project-history-table');
                if (data.rows || !data.errorMsg) {
                    $('#project-type').text('Project type: ' + data.current);
                    if (data.rows.length) {
                        Object.keys(data.rows[0]).forEach(function (row, index) {
                            var isIdentifier = row === "ID" ? 'data-identifier="true"' : '';
                            $projectHistoryTable.find('thead tr').append('<th data-column-id="' + row + '" '+ isIdentifier + '>' + row + '</th>');
                        });
                        
                        $modalGrid.bootgrid().bootgrid('append', data.rows);
                        $('#project-history-table-header').remove();
                    }
                } else {
                    showErrorMsg($modalGrid, $projectHistory, $projectHistoryTable, data.errorMsg);
                }
            }
        })
            
    });

    $('#projectHistory').on('hidden.bs.modal', function (e, data) {
        var $modalGrid = $("#project-history-table");
        $modalGrid.bootgrid('clear').bootgrid('destroy');
    });

    function clearTable(modalGrid, projectId) {
        modalGrid.find('tr').empty();
        $('#project-type').text('');
        $('.errorMsg').remove();
        modalGrid.bootgrid("destroy");
        $('#projectHistoryTitle').find('.project-id').text(projectId);
    };

    function showErrorMsg(modalGrid, projectHistory, projectHistoryTable, errorMsg) {
        modalGrid.find('tr').empty();
        projectHistory.find('#project-type').text('');
        projectHistoryTable.append('<h1 class="text-center errorMsg">'+ errorMsg +'</h1>');
    };

    if ($grid.length === 0) {
        return;
    }

    $('.search-type').text('Projects');
})(jQuery, window);
