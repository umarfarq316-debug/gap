/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import {
    Table,
    Dropdown,
    message,
    Popconfirm,
    Row,
    Col,
    Card,
    Button,
    Tag,
    Spin,
    Input,
    Select,
    Space,
    Divider
} from 'antd';
import { useStoreState, useStoreActions } from 'easy-peasy';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getGlobalUrls, fetchRequest, getGlobalSettings } from '../helpers';
import styles from './Articles.module.scss';
import Resource from '../helpers/resources';

const { Option } = Select;
const { Button: DDButton } = Dropdown;
const { Search } = Input;

/**
 * @component
 * @returns {ReactElement} Component for rendering Articles page
 */
function Articles() {
    const globalSettings = getGlobalSettings();
    const pageSize = globalSettings.pageSizeArticle;
    const loadArticles = useStoreActions(actions => actions.articles.loadServerArticles);
    const loadMore = useStoreState((state) =>state.articles.loadMore);
    const deleteArticle = useStoreActions((actions) => actions.articles.remove);
    const articles = useStoreState((state) => state.articles.getAll());
    const [articleLoadCount, setArticleLoadCount] = useState(pageSize);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortQuery, setSortQuery] = useState('recent');
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const api = getGlobalUrls();

    useEffect(() => {
        setLoading(true);
        loadArticles({ start: 1, size: pageSize, q: searchQuery, sort: sortQuery, count: articleLoadCount }).then(() => {
            setLoading(false);
        });
    }, [pageSize, searchQuery, sortQuery, articleLoadCount]);

    const confirmDeleteArticle = async (id) => {
        setLoading(true);
        const res = await fetchRequest('DELETE', api?.deleteArticle, { id });

        if (res.success) {
            setLoading(false);
            deleteArticle({ id });
            message.success(Resource.msg('notificationDelete', 'articles', null));
            navigate('/', { replace: true });
        } else {
            message.error(res.message);
            setLoading(false);
        }
    };
    const renderDelete = (record) => ({
        items: [
            {
                key: '2',
                danger: true,
                label: (
                    <Popconfirm
                        title={Resource.msg('confirmationDelete', 'articles', null)}
                        onConfirm={() => confirmDeleteArticle(record.id)}
                        okText={Resource.msg('ctaYes', 'global', null)}
                        placement="top"
                        cancelText={Resource.msg('ctaNo', 'global', null)}
                    >
                        <a href="#">
                            {Resource.msg('ctaDelete', 'global', null)}
                        </a>
                    </Popconfirm>
                )
            }
        ]
    });

    const columns = [
        {
            title: Resource.msg('tableColumnId', 'articles', null),
            dataIndex: 'id'
        },
        {
            title: Resource.msg('tableColumnTitle', 'articles', null),
            dataIndex: 'title',
            render: (_, record) => <Link to={'/managearticle/' + record.id}>{record.title}</Link>
        },
        {
            title: Resource.msg('tableColumnCategories', 'articles', null),
            dataIndex: 'categories',
            render: (_, { categories }) => {
                return categories?.map((category) => <Link to={'/categories/' + category.id} key={category.id}> {category.id} </Link>);
            }
        },
        {
            title: Resource.msg('tableColumnTags', 'articles', null),
            dataIndex: 'tags',
            render: (_, { tags }) => (
                <>
                    {tags?.length > 0 &&
                        tags.map((tag) => {
                            return (
                                <Tag className={styles.tags} color="#2db7f5" key={tag.id}>
                                    <Link to={'/tags/' + tag.id}> {tag.id} </Link>
                                </Tag>
                            );
                        })}
                </>
            )
        },
        {
            title: Resource.msg('tableColumnPublishDate', 'articles', null),
            dataIndex: 'publishDate',
            render: (_, { publishDate }) => publishDate?.slice(0, 10)
        },
        {
            title: Resource.msg('ctaActions', 'global', null),
            render: (_, record) => (
                <DDButton menu={renderDelete(record)}>
                    <Link to={'/managearticle/' + record.id}>
                        {Resource.msg('ctaEdit', 'global', null)}
                    </Link>
                </DDButton>
            )
        }
    ];


    const handleSearchArticle = value => {
        setSearchQuery(value);
    };

    const handleChangeSearch = e => {
        const value = e.target.value;
        if (!value) {
            setSearchQuery('');
        }
    };

    const handleSortArticle = value => {
        setSortQuery(value);
    };

    const handleLoadMore = () => {
        setArticleLoadCount(articleLoadCount + pageSize);
    };
    return (
        <>
            <Space direction="vertical" size="middle" className={styles.cardSpace}>
                <Row align="middle" justify="space-between">
                    <Col>
                        <Space size="large">
                            {Resource.msg('sort', 'sorting', null)}
                            <Select
                                defaultValue="recent"
                                className={styles.sort}
                                onChange={handleSortArticle}
                            >
                                <Option value="asc">
                                    {Resource.msg('asc', 'sorting', null)}
                                </Option>
                                <Option value="desc">
                                    {Resource.msg('desc', 'sorting', null)}
                                </Option>
                                <Option value="recent">
                                    {Resource.msg('recent', 'sorting', null)}
                                </Option>
                            </Select>
                            <Divider type="vertical" />
                            <Search
                                placeholder={Resource.msg('searchArticle', 'articles', null)}
                                allowClear
                                onSearch={handleSearchArticle}
                                onChange={handleChangeSearch}
                                className={styles.search}
                            />
                            <Divider type="vertical" />
                            <Button type="primary">
                                <Link to="/managearticle">
                                    {Resource.msg('ctaAddNew', 'global', null)}
                                </Link>
                            </Button>
                        </Space>
                    </Col>
                </Row>
                <Card className={styles.cardBody}>
                    <Space direction="vertical" size="middle" className={styles.cardSpace}>
                        <Spin tip={Resource.msg('loading', 'global', null)} spinning={loading}>
                            <Table
                            columns={columns}
                            dataSource={articles}
                            pagination={false}
                            scroll={{ y: 500 }}
                            />
                        </Spin>

                    </Space>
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
        </>
    );
}

export default Articles;
