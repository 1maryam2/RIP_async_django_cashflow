import { type FC, useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import type { RootState, AppDispatch } from '../../store/store';
import { setFilter } from '../../store/filterSlice';
import { CartButton } from '../../components/CartButton/CartButton';
import { Breadcrumbs } from '../../components/Breadcrumbs/Breadcrumbs';
import type { Account } from '../../types/types';
import { getAccounts, getCartItemsCount } from '../../utils/api';
import { API_BASE_URL } from '../../config'; 
import './AccountsListPage.css';

import { Container, Form, Button, InputGroup, Row, Col, Spinner } from 'react-bootstrap';
import { LinkContainer } from 'react-router-bootstrap';

const defaultImageSrc = `${import.meta.env.BASE_URL}default-image.jpg`;

export const AccountsListPage: FC = () => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [cartItemsCount, setCartItemsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  
  const dispatch = useDispatch<AppDispatch>();
  const filters = useSelector((state: RootState) => state.filters);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    const loadInitialData = async () => {
      setLoading(true);
      try {
        const data = await getAccounts(filters);
        setAccounts(data);
      } catch (error) {
        console.error('Error loading accounts:', error);
      } finally {
        setLoading(false);
      }
    };
    const subscribeToUpdates = async () => {
      if (!isMounted.current) return;

      try {
        const queryParams = new URLSearchParams();
        queryParams.append('mode', 'long_polling');
        if (filters.search) queryParams.append('search', filters.search);
        if (filters.type) queryParams.append('type', filters.type);
        if (filters.category) queryParams.append('category', filters.category);
        const response = await fetch(`${API_BASE_URL}/api/accounts?${queryParams.toString()}`);

        if (response.ok) {
            const result = await response.json();
            if (!result.timeout) {
                const newData = Array.isArray(result.data) ? result.data : [];
                setAccounts(newData);
            }
        }
      } catch (error) {
        console.error("Polling connection lost, reconnecting...", error);
        await new Promise(resolve => setTimeout(resolve, 2000));
      } finally {
        if (isMounted.current) {
          subscribeToUpdates();
        }
      }
    };
    loadInitialData();
    loadCartCount();
    subscribeToUpdates();
    return () => {
      isMounted.current = false;
    };
  }, [filters]);

  const loadCartCount = async () => {
    try {
      const count = await getCartItemsCount();
      setCartItemsCount(count);
    } catch (error) {
      console.error('Error loading cart count:', error);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  return (
    <>
      <Container as="main" className="main-content">
        <Breadcrumbs />
        <h1 className="text-center">Добавьте счёт в ваш прогноз</h1>
        <div className="search-container">
          <Form className="w-100" onSubmit={handleSearch}>
            <Row className="g-3">
              <Col xs={12}>
                <InputGroup>
                  <Form.Control
                    type="text"
                    placeholder="Введите название операции"
                    value={filters.search}
                    onChange={(e) => dispatch(setFilter({ filterName: 'search', value: e.target.value }))}
                  />
                  <Button variant="dark" type="submit" disabled={loading}>
                    {loading ? '...' : 'найти'}
                  </Button>
                </InputGroup>
              </Col>
            </Row>
          </Form>
        </div>
        {loading ? (
          <div className="text-center">
            <Spinner animation="border" role="status">
              <span className="visually-hidden">Загрузка...</span>
            </Spinner>
          </div>
        ) : (
          <Row xs={1} md={2} lg={3} className="g-4">
            {Array.isArray(accounts) && accounts.map((account) => (
              <Col key={account.id}>
              <div className="card h-100">
                <img
                  src={account.image || defaultImageSrc}
                  alt={account.title}
                  className="icon-wrapper"
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith(defaultImageSrc)) {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = defaultImageSrc;
                    }
                  }}
                />
                <div className="card-body">
                  <h3 className="card-title">{account.title}</h3>
                  <div className="card-buttons">
                    <LinkContainer to={`/account/${account.id}`}>
                      <Button variant="outline-light">
                        Подробнее
                      </Button>
                    </LinkContainer>
                  </div>
                </div>
              </div>
            </Col>
          ))}
        </Row>
        )}
      </Container>
      <CartButton itemsCount={cartItemsCount} />
    </>
  );
};