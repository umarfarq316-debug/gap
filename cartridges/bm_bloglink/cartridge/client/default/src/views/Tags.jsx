/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import {
    Table,
    Dropdown,
    message,
    Popconfirm,
    Row,
    Card,
    Col,
    Button,
    Form,
    Input,
    Spin,
    Space,
    Select,
    Divider,
    Tree
} from 'antd';
import { useStoreState, useStoreActions } from 'easy-peasy';
import { useParams, useNavigate, Link } from 'react-router-dom';
import React, { useEffect, useState } from 'react';
import {
    getGlobalUrls, fetchRequest, getRequest, getGlobalResources, getGlobalSettings
} from '../helpers';
import style from './Tags.module.scss';
import Resource from '../helpers/resources';

const { Item } = Form;
const { Option } = Select;
const { Button: DDButton } = Dropdown;
const { Search } = Input;

/**
 * @component
 * @returns {ReactElement} Component for rendering Tags page
 */
function Tags() {
    const { id } = useParams();
    const navigate = useNavigate();
    const api = getGlobalUrls();
    const globalSettings = getGlobalSettings();
    const pageSize = globalSettings.pageSizeTag;
    const { DirectoryTree } = Tree;

    const [folderLoadCount, setFolderLoadCount] = useState(pageSize);
    const loadTags = useStoreActions(actions => actions.tags.loadServerTags);
    const deleteTag = useStoreActions(actions => actions.tags.remove);
    const updateTag = useStoreActions(actions => actions.tags.update);
    const addTag = useStoreActions(actions => actions.tags.add);
    const getTag = useStoreState(state => state.tags.getById(id));
    const tags = useStoreState(state => state.tags.getAll());
    const loadMore = useStoreState((state) =>state.tags.loadMore);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortQuery, setSortQuery] = useState('date-recent');
    const [locales, setLocales] = useState({ default: 'Default' });
    const [locale, setLocale] = useState('default');
    const [title, setTitle] = useState('');
    const [pdFolderId, setPdFolderId] = useState('');
    const [tagId, setTagId] = useState('');
    const [tagIdPrefix, setTagIdPrefix] = useState('');
    const [tagName, setTagName] = useState('');
    const [description, setDescription] = useState('');
    const [keywords, setKeywords] = useState([]);
    const [loadingTags, setLoadingTags] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setLoadingTags(true);
        setLocales(getGlobalResources().locale);
        loadTags({
            start: 1, size: pageSize, q: searchQuery, sort: sortQuery, count: folderLoadCount
        }).then(() => {
            setLoadingTags(false);
        });
    }, [pageSize, searchQuery, sortQuery, folderLoadCount]);

    const rules = [
        {
            required: true,
            message: Resource.msg('required', 'form', null)
        },
        {
            pattern: /^[^<>/]*$/,
            message: Resource.msg('errorSpecialCharacters', 'global', null)
        }
    ];

    const [form] = Form.useForm();

    const setTagData = tagData => {
        const localeData = locale.replace('_', '-');
        form.resetFields();
        form.setFieldValue(Resource.msg('namePDFolderId', 'form', null), tagData.pdFolderId);
        form.setFieldValue(Resource.msg('labelTitle', 'form', null), tagData.title[localeData]);
        form.setFieldValue(Resource.msg('labelName', 'form', null), tagData.name[localeData]);
        form.setFieldValue(Resource.msg('labelDescription', 'form', null), tagData.description[localeData]);
        form.setFieldValue(Resource.msg('labelKeywords', 'form', null), tagData.keywords[localeData]);
        setTagId(id);
        setTitle(tagData.title ? tagData.title[localeData] : '');
        setTagName(tagData.name ? tagData.name[localeData] : '');
        setDescription(tagData.description ? tagData.description[localeData] : '');
        setPdFolderId(tagData.pdFolderId);
        setKeywords(tagData.keywords ? tagData.keywords[localeData] : '');
    };

    const handleResetForm = () => {
        form.resetFields();
        setTagId('');
        setTitle('');
        setTagName('');
        setDescription('');
        setKeywords('');
        navigate('/tags', { replace: true });
    };

    useEffect(() => {
        if (id) {
            (async function () {
                setLoading(true);
                const loadedTags = await getRequest(api?.getTag, { id });
                const { success, data: tagData } = loadedTags;

                if (success) {
                    setTagData(tagData);
                    setTagIdPrefix(tagData.id.split('-t-')[0] + '-t-');
                    setLoading(false);
                } else {
                    message.error(tagData.message);
                    setLoading(false);
                }
            }());
        } else {
            handleResetForm();
        }
    }, [id, locale]);

    const handleConfirmDeleteTag = async (tId) => {
        setLoadingTags(true);
        const res = await fetchRequest('DELETE', api?.deleteTag, { id: tId });

        if (res.success) {
            setLoadingTags(false);
            deleteTag({ id: tId });
            message.success(Resource.msg('notificationDelete', 'tags', null));
            navigate('/tags', { replace: true });
        } else {
            message.error(res.message);
            setLoadingTags(false);
        }
    };

    const renderDelete = (record) => ({
        items: [
            {
                key: '2',
                danger: true,
                label: (
                    <Popconfirm
                        title={Resource.msg('confirmationDelete', 'tags', null)}
                        onConfirm={() => handleConfirmDeleteTag(record.id)}
                        okText={Resource.msg('ctaYes', 'global', null)}
                        placement='top'
                        cancelText={Resource.msg('ctaNo', 'global', null)}
                    >
                        <a href='#'>
                            {Resource.msg('ctaDelete', 'global', null)}
                        </a>
                    </Popconfirm>
                )
            }
        ]
    });

    const createTreeData = (entityStructure) => {
        const item = {
            title: entityStructure.id,
            selectable: false,
            key: entityStructure.key,
            children: []
        };

        if (entityStructure.articles) {
            const children = entityStructure.articles.map((value) => {
                return {
                    title: value.name,
                    key: value.id,
                    isLeaf: true
                };
            });
            item.children = children;
        }

        return [item];
    };

    const onSelectArticle = (keys, info) => {
        return navigate('/managearticle/' + info.node.key);
    };

    const tableColumns = [
        {
            title: Resource.msg('tableColumnId', 'tags', null),
            dataIndex: 'id',
            render: (_, record) => (
                <DirectoryTree
                    className={style.column_tree}
                    multiple
                    defaultExpandAll
                    onSelect={onSelectArticle}
                    treeData={createTreeData(record)}
                />
            )
        },
        {
            title: Resource.msg('tableColumnTitle', 'tags', null),
            dataIndex: 'title',
            render: (_, record) => (
                <Link className={style.table_columns} to={'/tags/' + record.id}>{record.title?.default}</Link>
            )
        },
        {
            title: Resource.msg('tableColumnArticleCount', 'tags', null),
            dataIndex: 'articleCount',
            align: 'center'
        },
        {
            title: Resource.msg('ctaActions', 'global', null),
            render: (_, record) => (
                <DDButton menu={renderDelete(record)}>
                    <Link to={'/tags/' + record.id}>
                        {Resource.msg('ctaEdit', 'global', null)}
                    </Link>
                </DDButton>
            )
        }
    ];

    const handleLocaleChange = (selectedLocale) => {
        setLocale(selectedLocale);
    };

    const handleFormSubmit = async () => {
        setLoading(true);

        const localeData = locale.replace('_', '-');
        let data = {
            id: tagId,
            name: {
                [localeData]: tagName
            },
            title: {
                [localeData]: title
            },
            description: {
                [localeData]: description
            },
            keywords: {
                [localeData]: keywords
            },
            pdFolderId,
            locale: localeData
        };

        const handleUpdateTag = async () => {
            let res;
            if (tagId && id) {
                res = await fetchRequest('PUT', api?.updateTag, { id: tagId }, data, {});
                if (res.success) {
                    res.data.prevId = data.prevId;
                }
            } else {
                res = await fetchRequest('POST', api?.addTag, { id: tagId }, data, {});
                if (!res.success) {
                    message.error(Resource.msg('errorIdExists', 'articles', null));
                    setLoading(false);
                    return;
                }
            }

            if (res.success) {
                message.success(Resource.msg(id ? 'notificationUpdated' : 'notificationAdded', 'tags', null));
                setLoading(false);

                if (id) {
                    updateTag(res.data);
                } else {
                    addTag(res.data);
                    handleResetForm();
                }

                navigate('/tags', { state: { refresh: true } });
            } else if (res.message) {
                message.error(res.message);
                setLoading(false);
            }
        };

        if (id && id !== tagId) {
            data.prevId = id;
        }

        await handleUpdateTag();
    };

    const handleTagSearch = value => {
        setSearchQuery(value);
    };

    const handleChangeSearch = e => {
        const value = e.target.value;
        if (!value) {
            setSearchQuery('');
        }
    };

    const handleSortTag = value => {
        setSortQuery(value);
    };

    const handleKeywordsChange = e => {
        setKeywords(e.target.value);
    };

    const handleLoadMore = () => {
        setFolderLoadCount(folderLoadCount + pageSize);
    };

    const copyTagID = (tID) => {
        navigator.clipboard.writeText(tID);
        message.success(Resource.msg('idCopiedWithSuccess', 'global', null));
    };

    return (
        <>
            <Space direction="vertical" size="middle" className={style.cardSpace}>
                <Row align='middle' justify='space-between'>
                    <Col>
                        <Space size='large'>
                            {Resource.msg('sort', 'sorting', null)}
                            <Select
                                defaultValue={Resource.msg('recent', 'sorting', null)}
                                className={style.sort}
                                onChange={handleSortTag}
                            >
                                <Option value="name-ascending">
                                    {Resource.msg('asc', 'sorting', null)}
                                </Option>
                                <Option value="name-descending">
                                    {Resource.msg('desc', 'sorting', null)}
                                </Option>
                                <Option value="date-recent">
                                    {Resource.msg('recent', 'sorting', null)}
                                </Option>
                            </Select>
                            <Divider type='vertical' />
                            <Search
                                placeholder={Resource.msg('searchTag', 'tags', null)}
                                allowClear
                                onSearch={handleTagSearch}
                                onChange={handleChangeSearch}
                                className={style.search}
                            />
                        </Space>
                    </Col>
                </Row>
                <Row gutter={32}>
                    <Col className='gutter-row' span={16}>
                        <Space direction="vertical" size="middle" className={style.cardSpace}>
                            <Card className={style.cardBody}>
                                <Spin tip={Resource.msg('loading', 'global', null)} spinning={loadingTags}>
                                    <Table
                                        columns={tableColumns}
                                        dataSource={tags}
                                        pagination={false}
                                        scroll={{ y: 400 }}
                                    />
                                </Spin>
                            </Card>
                            <Row align="middle" justify="center">
                                <Col>
                                    {loadMore ? (
                                        <Button type="primary" onClick={handleLoadMore}>
                                            {Resource.msg('ctaLoadMore', 'global', null)}
                                        </Button>
                                    ) : null}
                                </Col>
                            </Row>
                        </Space>
                    </Col>
                    <Col className='gutter-row' span={8}>
                        <Spin tip={Resource.msg('loading', 'global', null)} spinning={loading}>
                            <Form
                                form={form}
                                layout='vertical'
                                onFinish={() => {
                                    handleFormSubmit();
                                }}
                            >
                                <Row gutter={32}>
                                    <Col span={24}>
                                        <Card>
                                            <strong className={style.form__title} >
                                                {Resource.msg(id ? 'pageTitleEdit' : 'pageTitleAdd', 'tags', null)}
                                            </strong>
                                            <Form.Item label={Resource.msg('labelLocale', 'form', null)}>
                                                <Select
                                                    defaultValue='default'
                                                    className={style.locale}
                                                    value={locale}
                                                    onChange={handleLocaleChange}
                                                >
                                                    {
                                                        locales && Object.keys(locales).map(mapLocale => (
                                                            <Option value={mapLocale} key={mapLocale} >
                                                                {locales[mapLocale]}
                                                            </Option>
                                                        ))
                                                    }
                                                </Select>
                                            </Form.Item>
                                            { tagId && <Item
                                                label={Resource.msg('labelId', 'form', null)}
                                                rules={[
                                                    {
                                                        required: true,
                                                        message: Resource.msg('required', 'form', null)
                                                    }
                                                ]}
                                            >
                                                <Space>
                                                    <Input
                                                        showCount
                                                        maxLength={100}
                                                        placeholder={Resource.msg('placeholderTagId', 'form', null)}
                                                        addonBefore={ tagIdPrefix }
                                                        value={ tagId.split('-t-')[1]}
                                                        onChange={e => setTagId(tagIdPrefix + e.target.value)}
                                                    />
                                                    <Button type='primary' onClick={() => copyTagID(tagId)}>
                                                        {Resource.msg('ctaCopy', 'global', null)}
                                                    </Button>
                                                </Space>
                                            </Item> }
                                            <Item
                                                label={Resource.msg('labelPDFolderId', 'form', null)}
                                                name={Resource.msg('namePDFolderId', 'form', null)}
                                            >
                                                <Input
                                                    placeholder={Resource.msg('placeholderPDFolderId', 'form', null)}
                                                    value={pdFolderId}
                                                    disabled
                                                />
                                            </Item>
                                            <Item
                                                label={Resource.msg('labelTitle', 'form', null)}
                                                name={Resource.msg('labelTitle', 'form', null)}
                                                rules={rules}
                                            >
                                                <Input
                                                    showCount
                                                    maxLength={100}
                                                    placeholder={Resource.msg('placeholderTagTitle', 'form', null)}
                                                    value={title}
                                                    onChange={(e) => setTitle(e.target.value)}
                                                />
                                            </Item>
                                            <Item
                                                label={Resource.msg('labelName', 'form', null)}
                                                name={Resource.msg('labelName', 'form', null)}
                                                rules={rules}
                                            >
                                                <Input
                                                    showCount
                                                    maxLength={100}
                                                    placeholder={Resource.msg('placeholderTagName', 'form', null)}
                                                    value={tagName}
                                                    onChange={(e) => setTagName(e.target.value)}
                                                />
                                            </Item>
                                            <Item
                                                label={Resource.msg('labelDescription', 'form', null)}
                                                name={Resource.msg('labelDescription', 'form', null)}
                                                rules={rules}
                                            >
                                                <Input
                                                    showCount
                                                    maxLength={100}
                                                    placeholder={Resource.msg('placeholderTagDescription', 'form', null)}
                                                    value={description}
                                                    onChange={(e) => setDescription(e.target.value)}
                                                />
                                            </Item>

                                            <Divider />
                                            <Item
                                                label={Resource.msg('labelKeywords', 'form', null)}
                                                name={Resource.msg('labelKeywords', 'form', null)}
                                                rules={[rules[1]]}
                                            >
                                                <Input
                                                    value={keywords}
                                                    onChange={handleKeywordsChange}
                                                />
                                            </Item>
                                            <Row className={style.form__actions}>
                                                <Col span={8}>
                                                    {id && getTag && (
                                                        <Button
                                                            className={style.form__reset}
                                                            type='link'
                                                            danger
                                                        >
                                                            <Link to={'/tags/'}>
                                                                {Resource.msg('ctaCancel', 'global', null)}
                                                            </Link>
                                                        </Button>
                                                    )}
                                                </Col>
                                                <Col span={8} offset={8}>
                                                    <Row justify='end' align='middle'>
                                                        <Button type='primary' htmlType='submit'>
                                                            {Resource.msg('ctaSave', 'global', null)}
                                                        </Button>
                                                    </Row>
                                                </Col>
                                            </Row>
                                        </Card>
                                    </Col>
                                </Row>
                            </Form>
                        </Spin>
                    </Col>
                </Row>
            </Space>
        </>
    );
}

export default Tags;
