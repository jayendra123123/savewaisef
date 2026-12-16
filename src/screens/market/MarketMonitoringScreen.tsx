import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Modal,
  Alert,
  Platform,
  Switch
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { marketApi } from '../../api/services';
import {
  TwelveDataUsageMetrics,
  PriceAlertItem,
  MarketPriceItem,
  AssetType,
  AlertCondition,
  AlertIntention,
  MetalAiAnalysis,
  TwelveDataStockItem
} from '../../types';

const POPULAR_STOCKS = [
  { symbol: 'AAPL', name: 'Apple Inc.' },
  { symbol: 'MSFT', name: 'Microsoft Corp.' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.' },
  { symbol: 'AMZN', name: 'Amazon.com Inc.' },
  { symbol: 'NVDA', name: 'NVIDIA Corp.' },
  { symbol: 'TSLA', name: 'Tesla Inc.' },
  { symbol: 'META', name: 'Meta Platforms Inc.' },
  { symbol: 'BRK.B', name: 'Berkshire Hathaway' },
  { symbol: 'JPM', name: 'JPMorgan Chase & Co.' },
  { symbol: 'V', name: 'Visa Inc.' },
  { symbol: 'WMT', name: 'Walmart Inc.' },
  { symbol: 'NFLX', name: 'Netflix Inc.' },
  { symbol: 'DIS', name: 'Walt Disney Co.' },
  { symbol: 'AMD', name: 'Advanced Micro Devices' },
  { symbol: 'INTC', name: 'Intel Corp.' },
  { symbol: 'SPY', name: 'SPDR S&P 500 ETF' },
  { symbol: 'RELIANCE', name: 'Reliance Industries (NSE)' },
  { symbol: 'TCS', name: 'Tata Consultancy Services' },
  { symbol: 'INFY', name: 'Infosys Limited' }
];

export const MarketMonitoringScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();

  // Data states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [watchlist, setWatchlist] = useState<MarketPriceItem[]>([]);
  const [alerts, setAlerts] = useState<PriceAlertItem[]>([]);
  const [usage, setUsage] = useState<TwelveDataUsageMetrics | null>(null);

  // All Stocks Explorer state (Full Twelve Data Universe)
  const [stockViewMode, setStockViewMode] = useState<'WATCHLIST' | 'ALL_STOCKS'>('WATCHLIST');
  const [allStocks, setAllStocks] = useState<TwelveDataStockItem[]>([]);
  const [allStocksLoading, setAllStocksLoading] = useState(false);
  const [allStocksTotal, setAllStocksTotal] = useState(0);
  const [allStocksPage, setAllStocksPage] = useState(1);
  const [allStocksTotalPages, setAllStocksTotalPages] = useState(1);
  const [stockSearchQuery, setStockSearchQuery] = useState('');
  const [selectedExchange, setSelectedExchange] = useState('ALL');
  const [availableExchanges, setAvailableExchanges] = useState<string[]>([
    'ALL', 'NASDAQ', 'NYSE', 'NSE', 'BSE', 'LSE', 'TSX', 'XETRA'
  ]);

  // Gemini AI Metal Intelligence states
  const [metalAiAnalysis, setMetalAiAnalysis] = useState<{
    GOLD: MetalAiAnalysis | null;
    SILVER: MetalAiAnalysis | null;
  }>({ GOLD: null, SILVER: null });
  const [activeAiTab, setActiveAiTab] = useState<'GOLD' | 'SILVER'>('GOLD');
  const [loadingAi, setLoadingAi] = useState(false);
  const [expandedAlertId, setExpandedAlertId] = useState<string | null>(null);

  // Modal / Form state
  const [modalVisible, setModalVisible] = useState(false);
  const [assetType, setAssetType] = useState<AssetType>('GOLD');
  const [symbol, setSymbol] = useState('XAU');
  const [assetName, setAssetName] = useState('Gold Spot (INR)');
  const [intention, setIntention] = useState<AlertIntention>('BUY_ON_FALL');
  const [condition, setCondition] = useState<AlertCondition>('BELOW');
  const [targetPrice, setTargetPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [referencePrice, setReferencePrice] = useState<number | null>(null);

  const lastLoadTimeRef = useRef(0);

  const loadData = useCallback(async (force = false) => {
    const now = Date.now();
    // Throttle duplicate loads within 2.5 seconds unless explicitly forced via pull-to-refresh
    if (!force && now - lastLoadTimeRef.current < 2500) {
      return;
    }
    lastLoadTimeRef.current = now;

    try {
      const [watchlistData, alertsData, usageData] = await Promise.all([
        marketApi.getWatchlist().catch(() => ({ assets: [], usage: null })),
        marketApi.getAlerts().catch(() => ({ alerts: [], triggeredCount: 0, activeCount: 0 })),
        marketApi.getUsageMetrics().catch(() => null)
      ]);

      const rawAssets =
        watchlistData?.assets ||
        (watchlistData?.metals && watchlistData?.stocks
          ? [...watchlistData.metals, ...watchlistData.stocks]
          : Array.isArray(watchlistData)
          ? watchlistData
          : []);

      if (rawAssets && rawAssets.length > 0) {
        setWatchlist(rawAssets);
      }

      const rawAlerts =
        alertsData?.alerts ||
        alertsData?.all ||
        (Array.isArray(alertsData) ? alertsData : []);

      setAlerts(rawAlerts);

      if (usageData) {
        setUsage(usageData);
      } else if (watchlistData && watchlistData.usage) {
        setUsage(watchlistData.usage);
      }
    } catch (err) {
      console.warn('Failed to load market data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const fetchMetalAiAnalysis = useCallback(async (metalToFetch?: 'GOLD' | 'SILVER') => {
    try {
      setLoadingAi(true);
      const target = metalToFetch || activeAiTab;
      const res = await marketApi.getMetalAnalysis(target);
      if (res && res.aiAnalysis) {
        setMetalAiAnalysis((prev) => ({
          ...prev,
          [target]: res.aiAnalysis
        }));
      }
    } catch (err) {
      console.warn('Failed to fetch metal AI analysis:', err);
    } finally {
      setLoadingAi(false);
    }
  }, [activeAiTab]);

  const fetchAllStocks = useCallback(async (page = 1, search = '', exchange = 'ALL') => {
    try {
      setAllStocksLoading(true);
      const res = await marketApi.getAllStocks({
        page,
        limit: 20,
        search: search.trim() || undefined,
        exchange: exchange !== 'ALL' ? exchange : undefined
      });
      if (res && res.stocks) {
        setAllStocks(res.stocks);
        setAllStocksTotal(res.total);
        setAllStocksPage(res.page);
        setAllStocksTotalPages(res.totalPages);
        if (res.availableExchanges && res.availableExchanges.length > 0) {
          setAvailableExchanges(res.availableExchanges);
        }
      }
    } catch (err) {
      console.warn('Failed to load all stocks:', err);
    } finally {
      setAllStocksLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    fetchAllStocks(1, '', 'ALL');
    fetchMetalAiAnalysis('GOLD');
    fetchMetalAiAnalysis('SILVER');
    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
      fetchMetalAiAnalysis('GOLD');
      fetchMetalAiAnalysis('SILVER');
    });
    return unsubscribe;
  }, [navigation, loadData, fetchMetalAiAnalysis, fetchAllStocks]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData(true);
    fetchAllStocks(allStocksPage, stockSearchQuery, selectedExchange);
    fetchMetalAiAnalysis(activeAiTab);
  };

  const handleEvaluateAlerts = async () => {
    try {
      setEvaluating(true);
      const res = await marketApi.evaluateAlerts();
      if (res && res.alerts) {
        setAlerts(res.alerts);
      }
      if (res && res.usage) {
        setUsage(res.usage);
      }
      const triggered = res?.triggeredCount || 0;
      if (triggered > 0) {
        Alert.alert(
          'Alert Condition Met! 🎯',
          `${triggered} alert(s) reached your target conditions. Check notifications below.`
        );
      } else {
        Alert.alert('Market Check Complete', 'All active alerts evaluated against latest spot prices.');
      }
    } catch (err: any) {
      Alert.alert('Evaluation Notice', err?.response?.data?.message || 'Could not evaluate alerts right now.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleOpenAlertModal = (
    asset?: MarketPriceItem | TwelveDataStockItem | { symbol: string; name?: string; assetType?: AssetType; price?: number },
    preselectedIntention?: AlertIntention
  ) => {
    if (asset) {
      const assetTypeResolved: AssetType = ('assetType' in asset && asset.assetType) ? asset.assetType : 'STOCK';
      setAssetType(assetTypeResolved);
      setSymbol(asset.symbol);
      const isMetal = assetTypeResolved === 'GOLD' || assetTypeResolved === 'SILVER' || asset.symbol === 'XAU' || asset.symbol === 'XAG';
      const cleanName = isMetal ? (asset.name || '').replace(/\/USD\)/g, '/INR)').replace(/\(USD\)/g, '(INR)') : (asset.name || asset.symbol);
      setAssetName(cleanName);
      const priceVal = 'price' in asset && typeof asset.price === 'number' ? asset.price : null;
      setReferencePrice(priceVal);
      setTargetPrice(priceVal ? priceVal.toString() : '');
      const defaultInt = preselectedIntention || (isMetal ? 'BUY_ON_FALL' : 'MONITOR_GROWTH');
      setIntention(defaultInt);
      setCondition(defaultInt === 'BUY_ON_FALL' ? 'BELOW' : 'ABOVE');
    } else {
      setAssetType('GOLD');
      setSymbol('XAU');
      setAssetName('Gold Spot (INR)');
      const goldAsset = watchlist.find((w) => w.symbol === 'XAU');
      setReferencePrice(goldAsset?.price || null);
      setTargetPrice(goldAsset?.price ? goldAsset.price.toString() : '');
      const defaultInt = preselectedIntention || 'BUY_ON_FALL';
      setIntention(defaultInt);
      setCondition(defaultInt === 'BUY_ON_FALL' ? 'BELOW' : 'ABOVE');
    }
    setNotes('');
    setModalVisible(true);
  };

  const handleSelectAssetType = (type: AssetType) => {
    setAssetType(type);
    if (type === 'GOLD') {
      setSymbol('XAU');
      setAssetName('Gold Spot (INR)');
      const item = watchlist.find((w) => w.symbol === 'XAU');
      setReferencePrice(item?.price || null);
      setTargetPrice(item?.price ? item.price.toString() : '');
      setIntention('BUY_ON_FALL');
      setCondition('BELOW');
    } else if (type === 'SILVER') {
      setSymbol('XAG');
      setAssetName('Silver Spot (INR)');
      const item = watchlist.find((w) => w.symbol === 'XAG');
      setReferencePrice(item?.price || null);
      setTargetPrice(item?.price ? item.price.toString() : '');
      setIntention('BUY_ON_FALL');
      setCondition('BELOW');
    } else {
      setSymbol('AAPL');
      setAssetName('Apple Inc.');
      const item = watchlist.find((w) => w.symbol === 'AAPL');
      setReferencePrice(item?.price || null);
      setTargetPrice(item?.price ? item.price.toString() : '');
      setIntention('MONITOR_GROWTH');
      setCondition('ABOVE');
    }
  };

  const handleSelectStockSymbol = (stock: { symbol: string; name: string }) => {
    setSymbol(stock.symbol);
    setAssetName(stock.name);
    const item = watchlist.find((w) => w.symbol === stock.symbol);
    setReferencePrice(item?.price || null);
    if (item?.price) {
      setTargetPrice(item.price.toString());
    }
  };

  const handleStockSearch = () => {
    fetchAllStocks(1, stockSearchQuery, selectedExchange);
  };

  const handleStockSearchClear = () => {
    setStockSearchQuery('');
    fetchAllStocks(1, '', selectedExchange);
  };

  const handleExchangeSelect = (exch: string) => {
    setSelectedExchange(exch);
    fetchAllStocks(1, stockSearchQuery, exch);
  };

  const handleStockPageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= allStocksTotalPages && !allStocksLoading) {
      fetchAllStocks(newPage, stockSearchQuery, selectedExchange);
    }
  };

  const handleCreateAlert = async () => {
    const numPrice = parseFloat(targetPrice);
    if (isNaN(numPrice) || numPrice <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid positive target price.');
      return;
    }
    if (!symbol.trim()) {
      Alert.alert('Missing Symbol', 'Please enter or select a valid asset symbol.');
      return;
    }

    try {
      setSubmitting(true);
      const isMetal = assetType === 'GOLD' || assetType === 'SILVER';
      const alertCurrency = isMetal ? 'INR' : 'USD';
      const createdAlert = await marketApi.createAlert({
        assetType,
        symbol: symbol.trim().toUpperCase(),
        assetName: assetName.trim() || symbol.toUpperCase(),
        targetPrice: numPrice,
        condition,
        intention,
        currency: alertCurrency,
        notes: notes.trim() || undefined
      });

      if (createdAlert) {
        setAlerts((prev) => [createdAlert, ...prev.filter((a) => a._id !== createdAlert._id)]);
      }

      setModalVisible(false);

      const currSymbol = alertCurrency === 'INR' ? '₹' : '$';
      const strategyName = intention === 'BUY_ON_FALL'
        ? 'Buy when price falls (Buy Dip)'
        : intention === 'MONITOR_GROWTH'
        ? 'Monitor investment (notify on rise)'
        : `Target ${currSymbol}${numPrice.toLocaleString('en-IN')}`;

      Alert.alert(
        'Alert Configured! 🚀',
        `Strategy: "${strategyName}". When ${symbol.toUpperCase()} moves ${condition === 'ABOVE' ? 'above' : 'below'} ${currSymbol}${numPrice.toLocaleString('en-IN')}, you will receive a push notification with AI market analysis.`
      );
      loadData(true);
    } catch (err: any) {
      Alert.alert('Creation Failed', err?.response?.data?.message || 'Could not save price alert.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAlert = async (alertId: string) => {
    try {
      await marketApi.toggleAlert(alertId);
      loadData();
    } catch (err: any) {
      Alert.alert('Toggle Error', err?.response?.data?.message || 'Could not update alert.');
    }
  };

  const handleDeleteAlert = (alertItem: PriceAlertItem) => {
    Alert.alert(
      'Delete Alert',
      `Are you sure you want to remove the price alert for ${alertItem.symbol}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await marketApi.deleteAlert(alertItem._id);
              loadData();
            } catch (err: any) {
              Alert.alert('Delete Error', err?.response?.data?.message || 'Could not delete alert.');
            }
          }
        }
      ]
    );
  };

  const metals = watchlist.filter((w) => w.assetType === 'GOLD' || w.assetType === 'SILVER');
  const stocks = watchlist.filter((w) => w.assetType === 'STOCK');
  const triggeredAlerts = alerts.filter((a) => a.status === 'TRIGGERED');
  const activeAlerts = alerts.filter((a) => a.status !== 'TRIGGERED');

  const creditsUsed = usage?.creditsUsed ?? 0;
  const limit = usage?.limit ?? 700;
  const remainingCredits = usage?.remainingCredits ?? Math.max(0, limit - creditsUsed);
  const isLimitReached = usage?.isLimitReached ?? (creditsUsed >= limit);
  const usagePercent = Math.min(100, Math.round((creditsUsed / limit) * 100));

  if (loading && !watchlist.length && !usage) {
    return (
      <View style={[styles.centerContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={Colors.purple.primary} />
        <Text style={styles.loadingText}>Connecting to Live Market Feeds...</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* Top Header */}
      <View style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'android' ? 12 : 8) }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Ionicons name="chevron-back" size={24} color={Colors.purple.primary} />
        </TouchableOpacity>
        <View style={styles.headerTitleGroup}>
          <Text style={styles.headerTitle}>Market Monitoring</Text>
          <Text style={styles.headerSubtitle}>Commodities, Stocks & Live Alerts</Text>
        </View>
        <TouchableOpacity
          style={styles.evaluateBtn}
          onPress={handleEvaluateAlerts}
          disabled={evaluating}
          activeOpacity={0.7}
        >
          {evaluating ? (
            <ActivityIndicator size="small" color={Colors.purple.primary} />
          ) : (
            <Ionicons name="scan-outline" size={20} color={Colors.purple.primary} />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 90 }
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.purple.primary}
          />
        }
      >
        {/* ======================================================== */}
        {/* 1. TWELVE DATA USAGE METER BANNER (Strict 700 Limit) */}
        {/* ======================================================== */}
        <Card
          variant={isLimitReached ? 'default' : 'purple'}
          style={[
            styles.usageCard,
            isLimitReached && styles.usageCardLimitReached
          ]}
        >
          <View style={styles.usageHeader}>
            <View style={styles.usageIconRow}>
              <View
                style={[
                  styles.usageIconBox,
                  isLimitReached && styles.usageIconBoxLimit
                ]}
              >
                <Ionicons
                  name={isLimitReached ? 'pause-circle' : 'speedometer-outline'}
                  size={18}
                  color={isLimitReached ? '#DC2626' : Colors.purple.primary}
                />
              </View>
              <View>
                <Text style={styles.usageTitle}>Twelve Data Usage</Text>
                <Text style={styles.usageSubtitle}>
                  Application-level hard ceiling enforced
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.usagePill,
                isLimitReached ? styles.usagePillLimit : styles.usagePillActive
              ]}
            >
              <Text
                style={[
                  styles.usagePillText,
                  isLimitReached ? styles.usagePillTextLimit : styles.usagePillTextActive
                ]}
              >
                {isLimitReached ? 'PAUSED' : 'ACTIVE'}
              </Text>
            </View>
          </View>

          {/* Usage Counter: <X> / 700 credits */}
          <View style={styles.usageCounterRow}>
            <Text style={styles.usageCounterBig}>
              {creditsUsed} <Text style={styles.usageCounterMax}>/ {limit} credits</Text>
            </Text>
            <Text style={styles.usagePercentText}>{usagePercent}% used</Text>
          </View>

          {/* Progress Bar */}
          <View style={styles.usageTrack}>
            <View
              style={[
                styles.usageBar,
                { width: `${usagePercent}%` },
                isLimitReached
                  ? styles.usageBarDanger
                  : usagePercent >= 80
                  ? styles.usageBarWarning
                  : styles.usageBarSafe
              ]}
            />
          </View>

          {/* Limit Reached Banner Warning */}
          {isLimitReached ? (
            <View style={styles.limitReachedWarningBox}>
              <Ionicons name="alert-circle" size={18} color="#DC2626" />
              <Text style={styles.limitReachedWarningText}>
                Twelve Data daily limit reached. Market-data requests are paused until the next UTC day.
              </Text>
            </View>
          ) : (
            <Text style={styles.usageNote}>
              Twelve Data Basic plan allows 800 credits/day. Our app enforces a strict 700 ceiling to keep a safe 100-credit buffer.
            </Text>
          )}

          {/* Usage Metrics Badges */}
          <View style={styles.usageMetricsGrid}>
            <View style={styles.metricBadge}>
              <Text style={styles.metricBadgeLabel}>Remaining</Text>
              <Text style={[styles.metricBadgeVal, { color: isLimitReached ? '#DC2626' : Colors.green.primary }]}>
                {remainingCredits}
              </Text>
            </View>

            <View style={styles.metricBadge}>
              <Text style={styles.metricBadgeLabel}>UTC Date</Text>
              <Text style={styles.metricBadgeVal}>
                {usage?.utcDate || new Date().toISOString().slice(0, 10)}
              </Text>
            </View>

            <View style={styles.metricBadge}>
              <Text style={styles.metricBadgeLabel}>Blocked</Text>
              <Text style={[styles.metricBadgeVal, { color: (usage?.blockedRequests || 0) > 0 ? '#DC2626' : Colors.textSecondary }]}>
                {usage?.blockedRequests ?? 0}
              </Text>
            </View>
          </View>
        </Card>

        {/* ======================================================== */}
        {/* 2. TRIGGERED PRICE NOTIFICATIONS BANNER */}
        {/* ======================================================== */}
        {triggeredAlerts.length > 0 && (
          <View style={styles.triggeredSection}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionIconTitle}>
                <Ionicons name="notifications" size={18} color="#D97706" />
                <Text style={styles.sectionTitle}>
                  Triggered Alerts ({triggeredAlerts.length})
                </Text>
              </View>
            </View>

            {triggeredAlerts.map((item) => (
              <Card key={item._id} variant="default" style={styles.triggeredCard}>
                <View style={styles.triggeredHeader}>
                  <View style={styles.assetBadgeRow}>
                    <View
                      style={[
                        styles.assetTypeIconSmall,
                        item.assetType === 'GOLD'
                          ? styles.goldBg
                          : item.assetType === 'SILVER'
                          ? styles.silverBg
                          : styles.stockBg
                      ]}
                    >
                      <Ionicons
                        name={item.assetType === 'STOCK' ? 'trending-up' : 'medal'}
                        size={14}
                        color={item.assetType === 'GOLD' ? '#D97706' : item.assetType === 'SILVER' ? '#475569' : Colors.blue.primary}
                      />
                    </View>
                    <View>
                      <Text style={styles.alertSymbol}>{item.symbol}</Text>
                      <Text style={styles.alertAssetName}>
                        {(item.assetType === 'GOLD' || item.assetType === 'SILVER' || item.symbol === 'XAU' || item.symbol === 'XAG')
                          ? item.assetName.replace(/\/USD\)/g, '/INR)').replace(/\(USD\)/g, '(INR)')
                          : item.assetName}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.triggeredPill,
                      item.intention === 'BUY_ON_FALL' && styles.triggeredPillBuy,
                      item.intention === 'MONITOR_GROWTH' && styles.triggeredPillMonitor
                    ]}
                  >
                    <Text style={styles.triggeredPillText}>
                      {item.intention === 'BUY_ON_FALL'
                        ? 'BUY OPPORTUNITY 🛒'
                        : item.intention === 'MONITOR_GROWTH'
                        ? 'TARGET HIT 🚀'
                        : 'TARGET HIT 🎯'}
                    </Text>
                  </View>
                </View>

                <View style={styles.triggeredContent}>
                  <Text style={styles.triggeredMsg}>
                    {item.notificationMessage
                      ? (item.assetType === 'GOLD' || item.assetType === 'SILVER' || item.symbol === 'XAU' || item.symbol === 'XAG' || item.currency === 'INR')
                        ? item.notificationMessage
                            .replace(/\$([0-9,.]+)/g, '₹$1')
                            .replace(/\/USD\)/g, '/INR)')
                            .replace(/\(USD\)/g, '(INR)')
                        : item.notificationMessage
                      : `Price reached ${item.currency === 'INR' ? '₹' : '$'}${item.triggeredPrice?.toLocaleString('en-IN')} (Condition: ${item.condition === 'ABOVE' ? 'Above' : 'Below'} ${item.currency === 'INR' ? '₹' : '$'}${item.targetPrice.toLocaleString('en-IN')})`}
                  </Text>
                  <View style={styles.triggeredMetaRow}>
                    {item.triggeredAt && (
                      <Text style={styles.triggeredDate}>
                        Triggered: {new Date(item.triggeredAt).toLocaleString()}
                      </Text>
                    )}
                    {item.notificationSent && (
                      <View style={styles.emailSentBadge}>
                        <Ionicons name="checkmark-done" size={12} color="#15803D" />
                        <Text style={styles.emailSentBadgeText}>Push Notification Sent</Text>
                      </View>
                    )}
                  </View>
                </View>

                <View style={styles.triggeredActions}>
                  <TouchableOpacity
                    style={styles.triggeredDeleteBtn}
                    onPress={() => handleDeleteAlert(item)}
                  >
                    <Ionicons name="trash-outline" size={14} color="#DC2626" />
                    <Text style={styles.triggeredDeleteText}>Dismiss</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.triggeredReactivateBtn}
                    onPress={() => handleToggleAlert(item._id)}
                  >
                    <Ionicons name="refresh-outline" size={14} color={Colors.purple.primary} />
                    <Text style={styles.triggeredReactivateText}>Reactivate</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* ======================================================== */}
        {/* 3. LIVE MARKET WATCHLIST */}
        {/* ======================================================== */}
        <View style={styles.watchlistSection}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionIconTitle}>
              <Ionicons name="bar-chart-outline" size={18} color={Colors.blue.primary} />
              <Text style={styles.sectionTitle}>Market Watchlist</Text>
            </View>
            <TouchableOpacity
              style={styles.createAlertQuickBtn}
              onPress={() => handleOpenAlertModal()}
            >
              <Ionicons name="add" size={16} color="#FFFFFF" />
              <Text style={styles.createAlertQuickText}>New Alert</Text>
            </TouchableOpacity>
          </View>

          {/* Commodities / Precious Metals (Gold API) */}
          <Text style={styles.subCategoryTitle}>PRECIOUS METALS (GOLD API)</Text>
          <View style={styles.metalsGrid}>
            {metals.map((item) => {
              const isPositive = (item.change ?? 0) >= 0;
              const isGold = item.assetType === 'GOLD';

              return (
                <Card
                  key={item.symbol}
                  variant="default"
                  style={[styles.metalCard, isGold ? styles.goldBorder : styles.silverBorder]}
                >
                  <View style={styles.metalHeader}>
                    <View style={styles.metalIconWrapper}>
                      <Ionicons
                        name="medal"
                        size={18}
                        color={isGold ? '#D97706' : '#64748B'}
                      />
                    </View>
                    <View style={styles.sourceTag}>
                      <Text style={styles.sourceTagText}>Gold API</Text>
                    </View>
                  </View>

                  <Text style={styles.metalName}>
                    {item.name ? item.name.replace(/\/USD\)/g, '/INR)').replace(/\(USD\)/g, '(INR)') : (isGold ? 'Gold (XAU/INR)' : 'Silver (XAG/INR)')}
                  </Text>
                  <Text style={styles.metalSymbol}>{item.symbol} / INR</Text>

                  <Text style={styles.metalPrice}>
                    ₹{item.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>

                  <View style={styles.metalChangeRow}>
                    <Ionicons
                      name={isPositive ? 'arrow-up' : 'arrow-down'}
                      size={12}
                      color={isPositive ? Colors.green.primary : '#DC2626'}
                    />
                    <Text
                      style={[
                        styles.metalChangeText,
                        { color: isPositive ? Colors.green.primary : '#DC2626' }
                      ]}
                    >
                      {isPositive ? '+' : ''}
                      ₹{item.change?.toFixed(2)} ({isPositive ? '+' : ''}
                      {item.percentChange?.toFixed(2)}%)
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.cardSetAlertBtn}
                    onPress={() => handleOpenAlertModal(item)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="notifications-outline" size={13} color={Colors.purple.primary} />
                    <Text style={styles.cardSetAlertText}>Set Alert</Text>
                  </TouchableOpacity>
                </Card>
              );
            })}
          </View>

          {/* ======================================================== */}
          {/* 3B. AI PRECIOUS METALS INTELLIGENCE CARD */}
          {/* ======================================================== */}
          <Card variant="purple" style={styles.geminiMetalCard}>
            <View style={styles.geminiCardHeader}>
              <View style={styles.geminiTitleRow}>
                <View style={styles.geminiSparkleBox}>
                  <Ionicons name="sparkles" size={16} color="#6366F1" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.geminiCardTitle}>SaveWise AI Intelligence</Text>
                  <Text style={styles.geminiCardSub}>Precious metals trend analysis & educational strategy</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.refreshAiBtn}
                onPress={() => fetchMetalAiAnalysis(activeAiTab)}
                disabled={loadingAi}
              >
                {loadingAi ? (
                  <ActivityIndicator size="small" color="#6366F1" />
                ) : (
                  <Ionicons name="reload" size={15} color="#6366F1" />
                )}
              </TouchableOpacity>
            </View>

            {/* Metal Tabs: Gold (XAU) vs Silver (XAG) */}
            <View style={styles.geminiTabRow}>
              <TouchableOpacity
                style={[
                  styles.geminiTab,
                  activeAiTab === 'GOLD' && styles.geminiTabActiveGold
                ]}
                onPress={() => {
                  setActiveAiTab('GOLD');
                  if (!metalAiAnalysis.GOLD) fetchMetalAiAnalysis('GOLD');
                }}
              >
                <Ionicons
                  name="medal"
                  size={14}
                  color={activeAiTab === 'GOLD' ? '#D97706' : '#64748B'}
                />
                <Text
                  style={[
                    styles.geminiTabText,
                    activeAiTab === 'GOLD' && styles.geminiTabTextActiveGold
                  ]}
                >
                  Gold (XAU/INR)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.geminiTab,
                  activeAiTab === 'SILVER' && styles.geminiTabActiveSilver
                ]}
                onPress={() => {
                  setActiveAiTab('SILVER');
                  if (!metalAiAnalysis.SILVER) fetchMetalAiAnalysis('SILVER');
                }}
              >
                <Ionicons
                  name="medal-outline"
                  size={14}
                  color={activeAiTab === 'SILVER' ? '#475569' : '#64748B'}
                />
                <Text
                  style={[
                    styles.geminiTabText,
                    activeAiTab === 'SILVER' && styles.geminiTabTextActiveSilver
                  ]}
                >
                  Silver (XAG/INR)
                </Text>
              </TouchableOpacity>
            </View>

            {/* AI Analysis Content */}
            {(() => {
              const activeMetal = activeAiTab;
              const currentAi = metalAiAnalysis[activeMetal];
              const metalAsset = metals.find((m) => m.symbol === (activeMetal === 'GOLD' ? 'XAU' : 'XAG'));
              const isPositive = (metalAsset?.change ?? 0) >= 0;

              if (loadingAi && !currentAi) {
                return (
                  <View style={styles.aiLoadingBox}>
                    <ActivityIndicator size="small" color="#6366F1" />
                    <Text style={styles.aiLoadingText}>AI analyzing {activeMetal} market trends...</Text>
                  </View>
                );
              }

              const trend = currentAi?.trend || (isPositive ? 'BULLISH' : 'NEUTRAL');
              const trendColor = trend === 'BULLISH' ? '#10B981' : trend === 'BEARISH' ? '#DC2626' : '#64748B';
              const trendBg = trend === 'BULLISH' ? '#ECFDF5' : trend === 'BEARISH' ? '#FEF2F2' : '#F1F5F9';

              return (
                <View style={styles.aiBody}>
                  {/* Trend Indicator Pill & Live Quote */}
                  <View style={styles.aiTrendHeaderRow}>
                    <View style={[styles.aiTrendPill, { backgroundColor: trendBg }]}>
                      <Ionicons
                        name={trend === 'BULLISH' ? 'trending-up' : trend === 'BEARISH' ? 'trending-down' : 'remove-outline'}
                        size={14}
                        color={trendColor}
                      />
                      <Text style={[styles.aiTrendPillText, { color: trendColor }]}>
                        {trend} TREND
                      </Text>
                    </View>

                    {metalAsset && (
                      <Text style={styles.aiCurrentSpotText}>
                        Spot: ₹{metalAsset.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })} ({isPositive ? '+' : ''}{metalAsset.percentChange?.toFixed(2)}%)
                      </Text>
                    )}
                  </View>

                  {/* Summary */}
                  <Text style={styles.aiSummaryText}>
                    {currentAi?.summary || `${activeMetal === 'GOLD' ? 'Gold' : 'Silver'} spot price is actively monitored with live market feeds.`}
                  </Text>

                  {/* Market Drivers / Explanation */}
                  {currentAi?.explanation && (
                    <View style={styles.aiExplanationBox}>
                      <Text style={styles.aiSectionMiniTitle}>Market Drivers & Economic Context:</Text>
                      <Text style={styles.aiExplanationText}>{currentAi.explanation}</Text>
                    </View>
                  )}

                  {/* Educational Recommendation */}
                  {currentAi?.recommendation && (
                    <View style={styles.aiRecommendationBox}>
                      <View style={styles.aiRecommendationHeader}>
                        <Ionicons name="compass-outline" size={14} color="#4F46E5" />
                        <Text style={styles.aiRecommendationTitle}>Educational Strategy Note</Text>
                      </View>
                      <Text style={styles.aiRecommendationText}>{currentAi.recommendation}</Text>
                    </View>
                  )}

                  {/* Educational Takeaway */}
                  {currentAi?.educationalTakeaway && (
                    <Text style={styles.aiTakeawayText}>
                      💡 {currentAi.educationalTakeaway}
                    </Text>
                  )}

                  {/* Quick Action Buttons */}
                  <View style={styles.aiQuickActionRow}>
                    <TouchableOpacity
                      style={styles.aiQuickBuyBtn}
                      onPress={() => handleOpenAlertModal(metalAsset, 'BUY_ON_FALL')}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="arrow-down-circle" size={14} color="#15803D" />
                      <Text style={styles.aiQuickBuyText}>Buy When Falls</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.aiQuickMonitorBtn}
                      onPress={() => handleOpenAlertModal(metalAsset, 'MONITOR_GROWTH')}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="arrow-up-circle" size={14} color="#6366F1" />
                      <Text style={styles.aiQuickMonitorText}>Monitor Growth</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.aiDisclaimerFooter}>
                    *Educational insights powered by SaveWise AI. Does not execute automatic trades or provide financial advice.
                  </Text>
                </View>
              );
            })()}
          </Card>

          {/* Equities Directory (Twelve Data: Watchlist & Full 210,000+ Catalog) */}
          <View style={styles.stockSectionHeader}>
            <Text style={styles.subCategoryTitle}>
              EQUITIES (TWELVE DATA)
            </Text>
            <Text style={styles.stockSectionSubtitle}>
              {stockViewMode === 'WATCHLIST'
                ? `Real-time feed • ${stocks.length} featured market leaders`
                : `Full global catalog • ${allStocksTotal.toLocaleString()} stocks`}
            </Text>

            {/* View Mode Switcher */}
            <View style={styles.stockTabSwitcher}>
              <TouchableOpacity
                style={[
                  styles.stockTabBtn,
                  stockViewMode === 'WATCHLIST' && styles.stockTabBtnActive
                ]}
                onPress={() => setStockViewMode('WATCHLIST')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="star"
                  size={14}
                  color={stockViewMode === 'WATCHLIST' ? '#FFFFFF' : '#64748B'}
                />
                <Text
                  style={[
                    styles.stockTabText,
                    stockViewMode === 'WATCHLIST' && styles.stockTabTextActive
                  ]}
                >
                  Featured ({stocks.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.stockTabBtn,
                  stockViewMode === 'ALL_STOCKS' && styles.stockTabBtnActive
                ]}
                onPress={() => setStockViewMode('ALL_STOCKS')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="globe-outline"
                  size={14}
                  color={stockViewMode === 'ALL_STOCKS' ? '#FFFFFF' : '#64748B'}
                />
                <Text
                  style={[
                    styles.stockTabText,
                    stockViewMode === 'ALL_STOCKS' && styles.stockTabTextActive
                  ]}
                >
                  All Stocks (210k+)
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {stockViewMode === 'WATCHLIST' ? (
            <View style={styles.stocksList}>
              <View style={styles.watchlistBanner}>
                <Ionicons name="information-circle-outline" size={16} color="#6366F1" />
                <Text style={styles.watchlistBannerText}>
                  Showing real-time quotes for {stocks.length} top market leaders. Switch to "All Stocks" to search or filter across all 210,000+ equities supported by Twelve Data.
                </Text>
              </View>

              {stocks.map((stock) => {
                const isPositive = (stock.change ?? 0) >= 0;
                return (
                  <Card key={stock.symbol} variant="default" style={styles.stockItemCard}>
                    <View style={styles.stockRow}>
                      <View style={styles.stockIconBox}>
                        <Text style={styles.stockIconTicker}>
                          {stock.symbol.length > 4 ? stock.symbol.slice(0, 3) : stock.symbol}
                        </Text>
                      </View>

                      <View style={styles.stockInfoCol}>
                        <Text style={styles.stockSymbolText}>{stock.symbol}</Text>
                        <Text style={styles.stockNameText} numberOfLines={1}>
                          {stock.name}
                        </Text>
                      </View>

                      <View style={styles.stockPriceCol}>
                        <Text style={styles.stockPriceText}>
                          ${stock.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Text>
                        <Text
                          style={[
                            styles.stockChangeText,
                            { color: isPositive ? Colors.green.primary : '#DC2626' }
                          ]}
                        >
                          {isPositive ? '+' : ''}
                          {stock.change?.toFixed(2)} ({isPositive ? '+' : ''}
                          {stock.percentChange?.toFixed(2)}%)
                        </Text>
                      </View>

                      <TouchableOpacity
                        style={styles.stockAlertBtn}
                        onPress={() => handleOpenAlertModal(stock)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="notifications-outline" size={16} color={Colors.purple.primary} />
                      </TouchableOpacity>
                    </View>
                  </Card>
                );
              })}
            </View>
          ) : (
            <View style={styles.allStocksContainer}>
              {/* API Info Notice */}
              <View style={styles.twelveDataNoticeBox}>
                <View style={styles.twelveDataNoticeHeader}>
                  <Ionicons name="shield-checkmark-outline" size={16} color="#0D9488" />
                  <Text style={styles.twelveDataNoticeTitle}>Twelve Data Global Directory</Text>
                </View>
                <Text style={styles.twelveDataNoticeText}>
                  Explore 210,000+ stocks across 97 international exchanges (NASDAQ, NYSE, NSE, BSE, LSE, TSX). Reference browsing uses 0 API quote credits, preserving your 700 daily quote limit!
                </Text>
              </View>

              {/* Search Bar */}
              <View style={styles.stockSearchRow}>
                <View style={styles.stockSearchInputBox}>
                  <Ionicons name="search" size={18} color="#64748B" style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.stockSearchInput}
                    placeholder="Search by ticker or company name..."
                    placeholderTextColor="#94A3B8"
                    value={stockSearchQuery}
                    onChangeText={setStockSearchQuery}
                    onSubmitEditing={handleStockSearch}
                    returnKeyType="search"
                  />
                  {stockSearchQuery.length > 0 && (
                    <TouchableOpacity onPress={handleStockSearchClear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Ionicons name="close-circle" size={18} color="#94A3B8" />
                    </TouchableOpacity>
                  )}
                </View>
                <TouchableOpacity
                  style={styles.stockSearchBtn}
                  onPress={handleStockSearch}
                  activeOpacity={0.8}
                >
                  <Text style={styles.stockSearchBtnText}>Search</Text>
                </TouchableOpacity>
              </View>

              {/* Exchange Chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.exchangeChipsScroll}
                contentContainerStyle={styles.exchangeChipsContent}
              >
                {availableExchanges.map((exch) => {
                  const isSelected = selectedExchange === exch;
                  return (
                    <TouchableOpacity
                      key={exch}
                      style={[
                        styles.exchangeChip,
                        isSelected && styles.exchangeChipActive
                      ]}
                      onPress={() => handleExchangeSelect(exch)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.exchangeChipText,
                          isSelected && styles.exchangeChipTextActive
                        ]}
                      >
                        {exch}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Status Header */}
              <View style={styles.allStocksStatusBar}>
                <Text style={styles.allStocksCountText}>
                  Found <Text style={{ fontWeight: '800', color: '#0F172A' }}>{allStocksTotal.toLocaleString()}</Text> stocks
                  {selectedExchange !== 'ALL' ? ` on ${selectedExchange}` : ''}
                </Text>
                {allStocksTotalPages > 1 && (
                  <Text style={styles.allStocksPageIndicator}>
                    Page {allStocksPage} of {allStocksTotalPages}
                  </Text>
                )}
              </View>

              {/* List / Loading / Empty */}
              {allStocksLoading ? (
                <View style={styles.allStocksLoadingBox}>
                  <ActivityIndicator size="small" color={Colors.purple.primary} />
                  <Text style={styles.allStocksLoadingText}>Fetching Twelve Data equities catalog...</Text>
                </View>
              ) : allStocks.length === 0 ? (
                <Card variant="default" style={styles.emptyStockResults}>
                  <Ionicons name="search-outline" size={32} color="#94A3B8" />
                  <Text style={styles.emptyStockResultsTitle}>No Equities Found</Text>
                  <Text style={styles.emptyStockResultsSub}>
                    No stocks match "{stockSearchQuery}" on {selectedExchange}. Try clearing your search or selecting another exchange.
                  </Text>
                </Card>
              ) : (
                <View style={styles.stocksList}>
                  {allStocks.map((item) => (
                    <Card key={`${item.symbol}-${item.exchange}`} variant="default" style={styles.stockItemCard}>
                      <View style={styles.stockRow}>
                        <View style={styles.stockIconBox}>
                          <Text style={styles.stockIconTicker}>
                            {item.symbol.length > 4 ? item.symbol.slice(0, 3) : item.symbol}
                          </Text>
                        </View>

                        <View style={styles.stockInfoCol}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Text style={styles.stockSymbolText}>{item.symbol}</Text>
                            <View style={styles.stockExchangeTag}>
                              <Text style={styles.stockExchangeTagText}>{item.exchange || 'EQUITY'}</Text>
                            </View>
                          </View>
                          <Text style={styles.stockNameText} numberOfLines={1}>
                            {item.name || item.symbol}
                          </Text>
                          <View style={styles.stockMetaRow}>
                            <Text style={styles.stockMetaItem}>{item.country || 'Global'}</Text>
                            <Text style={styles.stockMetaBullet}>•</Text>
                            <Text style={styles.stockMetaItem}>{item.currency || 'USD'}</Text>
                            {item.type && (
                              <>
                                <Text style={styles.stockMetaBullet}>•</Text>
                                <Text style={styles.stockMetaItem}>{item.type}</Text>
                              </>
                            )}
                          </View>
                        </View>

                        <TouchableOpacity
                          style={styles.stockSetAlertPill}
                          onPress={() => handleOpenAlertModal(item)}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="notifications-outline" size={14} color={Colors.purple.primary} />
                          <Text style={styles.stockSetAlertPillText}>Alert</Text>
                        </TouchableOpacity>
                      </View>
                    </Card>
                  ))}
                </View>
              )}

              {/* Pagination Controls */}
              {allStocksTotalPages > 1 && (
                <View style={styles.paginationRow}>
                  <TouchableOpacity
                    style={[
                      styles.pageNavBtn,
                      (allStocksPage === 1 || allStocksLoading) && styles.pageNavBtnDisabled
                    ]}
                    onPress={() => handleStockPageChange(allStocksPage - 1)}
                    disabled={allStocksPage === 1 || allStocksLoading}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name="chevron-back"
                      size={16}
                      color={allStocksPage === 1 || allStocksLoading ? '#94A3B8' : '#0F172A'}
                    />
                    <Text
                      style={[
                        styles.pageNavBtnText,
                        (allStocksPage === 1 || allStocksLoading) && styles.pageNavBtnTextDisabled
                      ]}
                    >
                      Prev
                    </Text>
                  </TouchableOpacity>

                  <Text style={styles.paginationSummary}>
                    Page {allStocksPage} of {allStocksTotalPages}
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.pageNavBtn,
                      (allStocksPage >= allStocksTotalPages || allStocksLoading) && styles.pageNavBtnDisabled
                    ]}
                    onPress={() => handleStockPageChange(allStocksPage + 1)}
                    disabled={allStocksPage >= allStocksTotalPages || allStocksLoading}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.pageNavBtnText,
                        (allStocksPage >= allStocksTotalPages || allStocksLoading) && styles.pageNavBtnTextDisabled
                      ]}
                    >
                      Next
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={allStocksPage >= allStocksTotalPages || allStocksLoading ? '#94A3B8' : '#0F172A'}
                    />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </View>

        {/* ======================================================== */}
        {/* 4. ACTIVE PRICE ALERTS SECTION */}
        {/* ======================================================== */}
        <View style={styles.alertsSection}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionIconTitle}>
              <Ionicons name="alarm-outline" size={18} color={Colors.purple.primary} />
              <Text style={styles.sectionTitle}>
                Configured Price Alerts ({alerts.length})
              </Text>
            </View>
            <TouchableOpacity
              style={styles.addTextBtn}
              onPress={() => handleOpenAlertModal()}
            >
              <Text style={styles.addTextBtnTitle}>+ Add Alert</Text>
            </TouchableOpacity>
          </View>

          {alerts.length === 0 ? (
            <Card variant="default" style={styles.emptyCard}>
              <Ionicons name="notifications-off-outline" size={36} color="#94A3B8" />
              <Text style={styles.emptyTitle}>No Price Alerts Configured</Text>
              <Text style={styles.emptySubtitle}>
                Create an alert to get notified when Gold, Silver, or stocks hit your target buy or sell price.
              </Text>
              <TouchableOpacity
                style={styles.emptyActionBtn}
                onPress={() => handleOpenAlertModal()}
              >
                <Text style={styles.emptyActionText}>Configure First Alert</Text>
              </TouchableOpacity>
            </Card>
          ) : (
            activeAlerts.map((item) => {
              const isAbove = item.condition === 'ABOVE';
              const isActive = item.status === 'ACTIVE';
              const isMetalItem = item.assetType === 'GOLD' || item.assetType === 'SILVER' || item.symbol === 'XAU' || item.symbol === 'XAG';
              const displayCurrSymbol = (isMetalItem || item.currency === 'INR') ? '₹' : '$';
              const cleanItemName = isMetalItem
                ? (item.assetName || '').replace(/\/USD\)/g, '/INR)').replace(/\(USD\)/g, '(INR)')
                : item.assetName;

              return (
                <Card key={item._id} variant="default" style={styles.alertCard}>
                  <View style={styles.alertRow}>
                    <View
                      style={[
                        styles.alertAssetIcon,
                        item.assetType === 'GOLD'
                          ? styles.goldBg
                          : item.assetType === 'SILVER'
                          ? styles.silverBg
                          : styles.stockBg
                      ]}
                    >
                      <Ionicons
                        name={item.assetType === 'STOCK' ? 'trending-up' : 'medal'}
                        size={16}
                        color={
                          item.assetType === 'GOLD'
                            ? '#D97706'
                            : item.assetType === 'SILVER'
                            ? '#475569'
                            : Colors.blue.primary
                        }
                      />
                    </View>

                    <View style={styles.alertMainInfo}>
                      <View style={styles.alertSymbolConditionRow}>
                        <View>
                          <Text style={styles.alertItemSymbol}>{item.symbol}</Text>
                          {cleanItemName ? (
                            <Text style={[styles.alertAssetName, { fontSize: 11, color: '#64748B' }]}>{cleanItemName}</Text>
                          ) : null}
                        </View>
                        {item.intention === 'BUY_ON_FALL' ? (
                          <View style={styles.intentionBadgeBuySmall}>
                            <Ionicons name="arrow-down-circle" size={11} color="#15803D" />
                            <Text style={styles.intentionBadgeTextBuySmall}>Buy on Dip (≤)</Text>
                          </View>
                        ) : item.intention === 'MONITOR_GROWTH' ? (
                          <View style={styles.intentionBadgeMonitorSmall}>
                            <Ionicons name="arrow-up-circle" size={11} color="#6366F1" />
                            <Text style={styles.intentionBadgeTextMonitorSmall}>Track Growth (≥)</Text>
                          </View>
                        ) : (
                          <View
                            style={[
                              styles.conditionBadge,
                              isAbove ? styles.conditionAbove : styles.conditionBelow
                            ]}
                          >
                            <Ionicons
                              name={isAbove ? 'arrow-up' : 'arrow-down'}
                              size={11}
                              color={isAbove ? Colors.green.primary : '#2563EB'}
                            />
                            <Text
                              style={[
                                styles.conditionText,
                                { color: isAbove ? Colors.green.primary : '#2563EB' }
                              ]}
                            >
                              {isAbove ? 'Rises Above' : 'Falls Below'}
                            </Text>
                          </View>
                        )}
                      </View>

                      <Text style={styles.alertTargetText}>
                        Target: {displayCurrSymbol}{item.targetPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </Text>

                      {item.currentPrice && (
                        <Text style={styles.alertCurrentText}>
                          Current: {displayCurrSymbol}{item.currentPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </Text>
                      )}

                      {/* AI Trend and Insight for this Alert */}
                      {item.aiAnalysis && (
                        <View style={styles.alertAiBox}>
                          <TouchableOpacity
                            style={styles.alertAiHeaderBtn}
                            onPress={() => setExpandedAlertId(expandedAlertId === item._id ? null : item._id)}
                            activeOpacity={0.7}
                          >
                            <View style={styles.alertAiBadge}>
                              <Ionicons name="sparkles" size={11} color="#4F46E5" />
                              <Text style={styles.alertAiBadgeText}>
                                AI: {item.aiAnalysis.trend}
                              </Text>
                            </View>
                            <Ionicons
                              name={expandedAlertId === item._id ? 'chevron-up' : 'chevron-down'}
                              size={12}
                              color="#6366F1"
                            />
                          </TouchableOpacity>

                          {expandedAlertId === item._id && (
                            <View style={styles.alertAiDetails}>
                              <Text style={styles.alertAiSummary}>{item.aiAnalysis.summary}</Text>
                              {item.aiAnalysis.recommendation ? (
                                <Text style={styles.alertAiRec}>
                                  💡 {item.aiAnalysis.recommendation}
                                </Text>
                              ) : null}
                            </View>
                          )}
                        </View>
                      )}

                      {/* Push notification status */}
                      <View style={styles.alertEmailStatusRow}>
                        <Ionicons name="notifications-outline" size={11} color="#10B981" />
                        <Text style={styles.alertEmailStatusText}>
                          Push Alert Active
                        </Text>
                      </View>

                      {item.notes ? (
                        <Text style={styles.alertNotesText}>Note: {item.notes}</Text>
                      ) : null}
                    </View>

                    <View style={styles.alertActionsCol}>
                      <Switch
                        value={isActive}
                        onValueChange={() => handleToggleAlert(item._id)}
                        trackColor={{ false: '#CBD5E1', true: Colors.purple.light }}
                        thumbColor={isActive ? Colors.purple.primary : '#F1F5F9'}
                      />
                      <TouchableOpacity
                        style={styles.deleteAlertBtn}
                        onPress={() => handleDeleteAlert(item)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="trash-outline" size={15} color="#94A3B8" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </Card>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* ======================================================== */}
      {/* 5. CREATE ALERT MODAL */}
      {/* ======================================================== */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Set Price Alert</Text>
                <Text style={styles.modalSubtitle}>Get automatic notifications when prices shift</Text>
              </View>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Asset Type Selector */}
              <Text style={styles.fieldLabel}>ASSET CATEGORY</Text>
              <View style={styles.typeSelectorRow}>
                <TouchableOpacity
                  style={[
                    styles.typeSelectorTab,
                    assetType === 'STOCK' && styles.typeSelectorTabActive
                  ]}
                  onPress={() => handleSelectAssetType('STOCK')}
                >
                  <Ionicons
                    name="trending-up"
                    size={16}
                    color={assetType === 'STOCK' ? '#FFFFFF' : '#64748B'}
                  />
                  <Text
                    style={[
                      styles.typeSelectorText,
                      assetType === 'STOCK' && styles.typeSelectorTextActive
                    ]}
                  >
                    Stock
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.typeSelectorTab,
                    assetType === 'GOLD' && styles.typeSelectorTabActive
                  ]}
                  onPress={() => handleSelectAssetType('GOLD')}
                >
                  <Ionicons
                    name="medal"
                    size={16}
                    color={assetType === 'GOLD' ? '#FFFFFF' : '#64748B'}
                  />
                  <Text
                    style={[
                      styles.typeSelectorText,
                      assetType === 'GOLD' && styles.typeSelectorTextActive
                    ]}
                  >
                    Gold
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.typeSelectorTab,
                    assetType === 'SILVER' && styles.typeSelectorTabActive
                  ]}
                  onPress={() => handleSelectAssetType('SILVER')}
                >
                  <Ionicons
                    name="medal-outline"
                    size={16}
                    color={assetType === 'SILVER' ? '#FFFFFF' : '#64748B'}
                  />
                  <Text
                    style={[
                      styles.typeSelectorText,
                      assetType === 'SILVER' && styles.typeSelectorTextActive
                    ]}
                  >
                    Silver
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Stock Quick Selector or Symbol Input */}
              {assetType === 'STOCK' ? (
                <>
                  <Text style={styles.fieldLabel}>POPULAR TICKERS</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.pillRowScroll}
                    style={styles.pillRowWrapper}
                  >
                    {POPULAR_STOCKS.map((s) => (
                      <TouchableOpacity
                        key={s.symbol}
                        style={[
                          styles.stockPill,
                          symbol === s.symbol && styles.stockPillActive
                        ]}
                        onPress={() => handleSelectStockSymbol(s)}
                      >
                        <Text
                          style={[
                            styles.stockPillText,
                            symbol === s.symbol && styles.stockPillTextActive
                          ]}
                        >
                          {s.symbol}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <Text style={styles.fieldLabel}>SYMBOL (TICKER)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={symbol}
                    onChangeText={(val) => setSymbol(val.toUpperCase())}
                    placeholder="e.g. AAPL, NVDA, TSLA, RELIANCE, TCS"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="characters"
                  />
                  <Text style={styles.modalStockHint}>
                    💡 Enter any valid ticker from Twelve Data's 210,000+ global stocks (e.g. AAPL, RELIANCE, TCS, MSFT).
                  </Text>
                </>
              ) : (
                <View style={styles.metalChosenBox}>
                  <Text style={styles.metalChosenTitle}>{assetName}</Text>
                  <Text style={styles.metalChosenSub}>
                    Source: Gold API Live Feed ({symbol}/INR)
                  </Text>
                </View>
              )}

              {/* Current Reference Price */}
              {referencePrice && (
                <View style={styles.refPriceBox}>
                  <Text style={styles.refPriceLabel}>Current Market Price:</Text>
                  <Text style={styles.refPriceValue}>
                    {assetType === 'GOLD' || assetType === 'SILVER' ? '₹' : '$'}{referencePrice.toLocaleString('en-IN')}
                  </Text>
                </View>
              )}

              {/* User Intention / Strategy */}
              <Text style={styles.fieldLabel}>CHOOSE YOUR INTENTION / STRATEGY</Text>
              <View style={styles.intentionGroup}>
                <TouchableOpacity
                  style={[
                    styles.intentionCard,
                    intention === 'BUY_ON_FALL' && styles.intentionCardActiveBuy
                  ]}
                  onPress={() => {
                    setIntention('BUY_ON_FALL');
                    setCondition('BELOW');
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.intentionCardLeft}>
                    <View style={[styles.intentionRadio, intention === 'BUY_ON_FALL' && styles.intentionRadioActiveBuy]}>
                      {intention === 'BUY_ON_FALL' && <View style={styles.intentionRadioDotBuy} />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.intentionCardTitle, intention === 'BUY_ON_FALL' && styles.intentionCardTitleActiveBuy]}>
                        🟢 Buy when price falls (Buy Dip)
                      </Text>
                      <Text style={styles.intentionCardDesc}>
                        Alert me when price dips to entry target to accumulate {assetType === 'STOCK' ? symbol : assetName}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.intentionCard,
                    intention === 'MONITOR_GROWTH' && styles.intentionCardActiveMonitor
                  ]}
                  onPress={() => {
                    setIntention('MONITOR_GROWTH');
                    setCondition('ABOVE');
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.intentionCardLeft}>
                    <View style={[styles.intentionRadio, intention === 'MONITOR_GROWTH' && styles.intentionRadioActiveMonitor]}>
                      {intention === 'MONITOR_GROWTH' && <View style={styles.intentionRadioDotMonitor} />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.intentionCardTitle, intention === 'MONITOR_GROWTH' && styles.intentionCardTitleActiveMonitor]}>
                        🟣 Monitor investment (notify on rise)
                      </Text>
                      <Text style={styles.intentionCardDesc}>
                        Track holding and notify when value appreciates to target gain
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.intentionCard,
                    intention === 'PRICE_THRESHOLD' && styles.intentionCardActiveCustom
                  ]}
                  onPress={() => setIntention('PRICE_THRESHOLD')}
                  activeOpacity={0.7}
                >
                  <View style={styles.intentionCardLeft}>
                    <View style={[styles.intentionRadio, intention === 'PRICE_THRESHOLD' && styles.intentionRadioActiveCustom]}>
                      {intention === 'PRICE_THRESHOLD' && <View style={styles.intentionRadioDotCustom} />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.intentionCardTitle, intention === 'PRICE_THRESHOLD' && styles.intentionCardTitleActiveCustom]}>
                        ⚪ Custom Price Level (Manual)
                      </Text>
                      <Text style={styles.intentionCardDesc}>
                        Manually select Above (≥) or Below (≤) condition
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Show condition selector only if Custom Threshold is chosen */}
              {intention === 'PRICE_THRESHOLD' && (
                <>
                  <Text style={styles.fieldLabel}>TRIGGER CONDITION</Text>
                  <View style={styles.conditionSelectorRow}>
                    <TouchableOpacity
                      style={[
                        styles.conditionTab,
                        condition === 'ABOVE' && styles.conditionTabActiveGreen
                      ]}
                      onPress={() => setCondition('ABOVE')}
                    >
                      <Ionicons
                        name="trending-up"
                        size={18}
                        color={condition === 'ABOVE' ? Colors.green.primary : '#64748B'}
                      />
                      <Text
                        style={[
                          styles.conditionTabText,
                          condition === 'ABOVE' && styles.conditionTabTextActiveGreen
                        ]}
                      >
                        Rises Above (≥)
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.conditionTab,
                        condition === 'BELOW' && styles.conditionTabActiveBlue
                      ]}
                      onPress={() => setCondition('BELOW')}
                    >
                      <Ionicons
                        name="trending-down"
                        size={18}
                        color={condition === 'BELOW' ? '#2563EB' : '#64748B'}
                      />
                      <Text
                        style={[
                          styles.conditionTabText,
                          condition === 'BELOW' && styles.conditionTabTextActiveBlue
                        ]}
                      >
                        Falls Below (≤)
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}

              {/* AI Strategy Preview in Modal */}
              {(assetType === 'GOLD' || assetType === 'SILVER') && (
                <View style={styles.modalAiPreviewBox}>
                  <View style={styles.modalAiPreviewHeader}>
                    <Ionicons name="sparkles" size={13} color="#4F46E5" />
                    <Text style={styles.modalAiPreviewTitle}>AI Strategy Context</Text>
                    {metalAiAnalysis[assetType]?.trend && (
                      <View style={[
                        styles.modalAiTrendPill,
                        {
                          backgroundColor: metalAiAnalysis[assetType]?.trend === 'BULLISH'
                            ? '#DCFCE7'
                            : metalAiAnalysis[assetType]?.trend === 'BEARISH'
                            ? '#FEE2E2'
                            : '#F1F5F9'
                        }
                      ]}>
                        <Text style={[
                          styles.modalAiTrendText,
                          {
                            color: metalAiAnalysis[assetType]?.trend === 'BULLISH'
                              ? '#15803D'
                              : metalAiAnalysis[assetType]?.trend === 'BEARISH'
                              ? '#DC2626'
                              : '#475569'
                          }
                        ]}>
                          {metalAiAnalysis[assetType]?.trend}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.modalAiPreviewSummary}>
                    {intention === 'BUY_ON_FALL'
                      ? 'AI Strategy: Buy-on-dip alerts notify you when pullbacks occur. Setting a realistic support level avoids chasing rallies.'
                      : intention === 'MONITOR_GROWTH'
                      ? 'AI Strategy: Growth monitoring notifies you when appreciation targets are achieved so you can review your financial goals.'
                      : 'AI will ground the alert in real market prices and include educational trend notes in your notification.'}
                  </Text>
                </View>
              )}

              {/* Target Price */}
              <Text style={styles.fieldLabel}>
                TARGET PRICE ({assetType === 'GOLD' || assetType === 'SILVER' ? '₹ INR' : '$ USD'})
              </Text>
              <TextInput
                style={styles.textInput}
                value={targetPrice}
                onChangeText={setTargetPrice}
                placeholder={assetType === 'GOLD' ? 'e.g. 400000.00' : assetType === 'SILVER' ? 'e.g. 5750.00' : 'e.g. 250.00'}
                placeholderTextColor="#94A3B8"
                keyboardType="decimal-pad"
              />

              {/* Optional Notes */}
              <Text style={styles.fieldLabel}>NOTES (OPTIONAL)</Text>
              <TextInput
                style={[styles.textInput, { height: 60, textAlignVertical: 'top' }]}
                value={notes}
                onChangeText={setNotes}
                placeholder="e.g. Accumulate more units on pullback"
                placeholderTextColor="#94A3B8"
                multiline
              />

              {/* Submit Button */}
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleCreateAlert}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
                    <Text style={styles.submitBtnText}>Create Price Alert</Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background
  },
  centerContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  loadingText: {
    marginTop: 14,
    fontSize: 15,
    fontWeight: '500',
    color: '#64748B'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9'
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FAF5FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12
  },
  headerTitleGroup: {
    flex: 1
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3
  },
  headerSubtitle: {
    fontSize: 13.5,
    color: '#64748B',
    marginTop: 2
  },
  evaluateBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FAF5FF',
    alignItems: 'center',
    justifyContent: 'center'
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 12
  },

  // Usage Meter Card Styles
  usageCard: {
    padding: 20,
    marginBottom: 18,
    borderRadius: 22
  },
  usageCardLimitReached: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2'
  },
  usageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  usageIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  usageIconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center'
  },
  usageIconBoxLimit: {
    backgroundColor: '#FEE2E2'
  },
  usageTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#0F172A'
  },
  usageSubtitle: {
    fontSize: 13,
    color: '#64748B'
  },
  usagePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12
  },
  usagePillActive: {
    backgroundColor: '#DCFCE7'
  },
  usagePillLimit: {
    backgroundColor: '#FEE2E2'
  },
  usagePillText: {
    fontSize: 12,
    fontWeight: '800'
  },
  usagePillTextActive: {
    color: '#15803D'
  },
  usagePillTextLimit: {
    color: '#DC2626'
  },
  usageCounterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 16,
    marginBottom: 8
  },
  usageCounterBig: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A'
  },
  usageCounterMax: {
    fontSize: 15.5,
    fontWeight: '600',
    color: '#64748B'
  },
  usagePercentText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#64748B'
  },
  usageTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 12
  },
  usageBar: {
    height: '100%',
    borderRadius: 5
  },
  usageBarSafe: {
    backgroundColor: Colors.purple.primary
  },
  usageBarWarning: {
    backgroundColor: '#D97706'
  },
  usageBarDanger: {
    backgroundColor: '#DC2626'
  },
  limitReachedWarningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 12,
    marginVertical: 8
  },
  limitReachedWarningText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#B91C1C',
    lineHeight: 19
  },
  usageNote: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 19,
    marginBottom: 10
  },
  usageMetricsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8
  },
  metricBadge: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    alignItems: 'center'
  },
  metricBadgeLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600'
  },
  metricBadgeVal: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 3
  },

  // Triggered Section
  triggeredSection: {
    marginBottom: 20
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  sectionIconTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A'
  },
  triggeredCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    marginBottom: 12,
    padding: 16
  },
  triggeredHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  assetBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  assetTypeIconSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  goldBg: {
    backgroundColor: '#FEF3C7'
  },
  silverBg: {
    backgroundColor: '#F1F5F9'
  },
  stockBg: {
    backgroundColor: '#EFF6FF'
  },
  alertSymbol: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A'
  },
  alertAssetName: {
    fontSize: 11,
    color: '#64748B'
  },
  triggeredPill: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8
  },
  triggeredPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF'
  },
  triggeredContent: {
    marginTop: 10
  },
  triggeredMsg: {
    fontSize: 13,
    fontWeight: '600',
    color: '#92400E'
  },
  triggeredDate: {
    fontSize: 11,
    color: '#B45309',
    marginTop: 3
  },
  triggeredActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 10
  },
  triggeredDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8
  },
  triggeredDeleteText: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '600'
  },
  triggeredReactivateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8
  },
  triggeredReactivateText: {
    fontSize: 12,
    color: Colors.purple.primary,
    fontWeight: '600'
  },

  // Watchlist Section
  watchlistSection: {
    marginBottom: 20
  },
  createAlertQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.purple.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14
  },
  createAlertQuickText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF'
  },
  subCategoryTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: '#64748B',
    marginBottom: 10,
    marginTop: 6
  },
  metalsGrid: {
    flexDirection: 'row',
    gap: 14
  },
  metalCard: {
    flex: 1,
    padding: 16,
    borderRadius: 18
  },
  goldBorder: {
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B'
  },
  silverBorder: {
    borderLeftWidth: 4,
    borderLeftColor: '#94A3B8'
  },
  metalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  metalIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center'
  },
  sourceTag: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8
  },
  sourceTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569'
  },
  metalName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 10
  },
  metalSymbol: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 8
  },
  metalPrice: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A'
  },
  metalChangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    marginBottom: 12
  },
  metalChangeText: {
    fontSize: 13,
    fontWeight: '700'
  },
  cardSetAlertBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FAF5FF',
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.2,
    borderColor: '#E9D5FF'
  },
  cardSetAlertText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.purple.primary
  },

  // Stocks List
  stocksList: {
    gap: 10
  },
  stockItemCard: {
    padding: 14,
    borderRadius: 16
  },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  stockIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12
  },
  stockIconTicker: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.blue.primary
  },
  stockInfoCol: {
    flex: 1
  },
  stockSymbolText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A'
  },
  stockNameText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 1
  },
  stockPriceCol: {
    alignItems: 'flex-end',
    marginRight: 12
  },
  stockPriceText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A'
  },
  stockChangeText: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 1
  },
  stockAlertBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FAF5FF',
    alignItems: 'center',
    justifyContent: 'center'
  },

  // Alerts Section
  alertsSection: {
    marginBottom: 20
  },
  addTextBtn: {
    paddingVertical: 4
  },
  addTextBtnTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.purple.primary
  },
  emptyCard: {
    alignItems: 'center',
    padding: 28,
    borderRadius: 18
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 12
  },
  emptySubtitle: {
    fontSize: 13.5,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19
  },
  emptyActionBtn: {
    backgroundColor: Colors.purple.primary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 14,
    marginTop: 16
  },
  emptyActionText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF'
  },
  alertCard: {
    padding: 16,
    marginBottom: 10,
    borderRadius: 16
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  alertAssetIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12
  },
  alertMainInfo: {
    flex: 1
  },
  alertSymbolConditionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  alertItemSymbol: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A'
  },
  conditionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6
  },
  conditionAbove: {
    backgroundColor: '#DCFCE7'
  },
  conditionBelow: {
    backgroundColor: '#DBEAFE'
  },
  conditionText: {
    fontSize: 10,
    fontWeight: '700'
  },
  alertTargetText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2
  },
  alertCurrentText: {
    fontSize: 11,
    color: '#64748B'
  },
  alertNotesText: {
    fontSize: 10,
    color: '#94A3B8',
    fontStyle: 'italic',
    marginTop: 2
  },
  alertActionsCol: {
    alignItems: 'center',
    gap: 8,
    marginLeft: 8
  },
  deleteAlertBtn: {
    padding: 4
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'flex-end'
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A'
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2
  },
  modalCloseBtn: {
    padding: 4
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: '#64748B',
    marginBottom: 8,
    marginTop: 10
  },
  typeSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6
  },
  typeSelectorTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC'
  },
  typeSelectorTabActive: {
    backgroundColor: Colors.purple.primary,
    borderColor: Colors.purple.primary
  },
  typeSelectorText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B'
  },
  typeSelectorTextActive: {
    color: '#FFFFFF'
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10
  },
  stockPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9'
  },
  stockPillActive: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: Colors.blue.primary
  },
  stockPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569'
  },
  stockPillTextActive: {
    color: Colors.blue.primary
  },
  metalChosenBox: {
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 6
  },
  metalChosenTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A'
  },
  metalChosenSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2
  },
  refPriceBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 10,
    backgroundColor: '#FAF5FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E9D5FF',
    marginVertical: 6
  },
  refPriceLabel: {
    fontSize: 12,
    color: Colors.purple.primary,
    fontWeight: '600'
  },
  refPriceValue: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.purple.primary
  },
  conditionSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6
  },
  conditionTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC'
  },
  conditionTabActiveGreen: {
    backgroundColor: '#F0FDF4',
    borderColor: Colors.green.primary
  },
  conditionTabActiveBlue: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB'
  },
  conditionTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B'
  },
  conditionTabTextActiveGreen: {
    color: Colors.green.primary,
    fontWeight: '700'
  },
  conditionTabTextActiveBlue: {
    color: '#2563EB',
    fontWeight: '700'
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 6
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.purple.primary,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 16
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF'
  },

  // Gemini AI Precious Metals Card Styles
  geminiMetalCard: {
    padding: 16,
    marginTop: 12,
    marginBottom: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E0E7FF'
  },
  geminiCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  geminiTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1
  },
  geminiSparkleBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center'
  },
  geminiCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#312E81'
  },
  geminiCardSub: {
    fontSize: 11,
    color: '#6366F1'
  },
  refreshAiBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center'
  },
  geminiTabRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12
  },
  geminiTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0'
  },
  geminiTabActiveGold: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B'
  },
  geminiTabActiveSilver: {
    backgroundColor: '#F1F5F9',
    borderColor: '#64748B'
  },
  geminiTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B'
  },
  geminiTabTextActiveGold: {
    color: '#B45309',
    fontWeight: '700'
  },
  geminiTabTextActiveSilver: {
    color: '#334155',
    fontWeight: '700'
  },
  aiLoadingBox: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8
  },
  aiLoadingText: {
    fontSize: 13,
    color: '#6366F1',
    fontWeight: '500'
  },
  aiBody: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EEF2FF'
  },
  aiTrendHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  aiTrendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8
  },
  aiTrendPillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3
  },
  aiCurrentSpotText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A'
  },
  aiSummaryText: {
    fontSize: 13,
    lineHeight: 18,
    color: '#1E293B',
    fontWeight: '500',
    marginBottom: 10
  },
  aiExplanationBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#94A3B8'
  },
  aiSectionMiniTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    marginBottom: 3
  },
  aiExplanationText: {
    fontSize: 12,
    lineHeight: 17,
    color: '#334155'
  },
  aiRecommendationBox: {
    backgroundColor: '#F5F3FF',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#6366F1'
  },
  aiRecommendationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 3
  },
  aiRecommendationTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5',
    textTransform: 'uppercase'
  },
  aiRecommendationText: {
    fontSize: 12,
    lineHeight: 17,
    color: '#312E81'
  },
  aiTakeawayText: {
    fontSize: 11,
    color: '#64748B',
    fontStyle: 'italic',
    lineHeight: 16,
    marginBottom: 12
  },
  aiQuickActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2
  },
  aiQuickBuyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    backgroundColor: '#DCFCE7',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#86EFAC'
  },
  aiQuickBuyText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D'
  },
  aiQuickMonitorBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    backgroundColor: '#EEF2FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C7D2FE'
  },
  aiQuickMonitorText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5'
  },
  aiDisclaimerFooter: {
    fontSize: 10,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 14
  },

  // Modal Intention Cards
  intentionGroup: {
    gap: 8,
    marginBottom: 10
  },
  intentionCard: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#F8FAFC'
  },
  intentionCardActiveBuy: {
    borderColor: Colors.green.primary,
    backgroundColor: '#F0FDF4'
  },
  intentionCardActiveMonitor: {
    borderColor: Colors.purple.primary,
    backgroundColor: '#FAF5FF'
  },
  intentionCardActiveCustom: {
    borderColor: Colors.blue.primary,
    backgroundColor: '#EFF6FF'
  },
  intentionCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  intentionRadio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center'
  },
  intentionRadioActiveBuy: {
    borderColor: Colors.green.primary
  },
  intentionRadioActiveMonitor: {
    borderColor: Colors.purple.primary
  },
  intentionRadioActiveCustom: {
    borderColor: Colors.blue.primary
  },
  intentionRadioDotBuy: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Colors.green.primary
  },
  intentionRadioDotMonitor: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Colors.purple.primary
  },
  intentionRadioDotCustom: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Colors.blue.primary
  },
  intentionCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B'
  },
  intentionCardTitleActiveBuy: {
    color: '#15803D'
  },
  intentionCardTitleActiveMonitor: {
    color: '#6D28D9'
  },
  intentionCardTitleActiveCustom: {
    color: Colors.blue.primary
  },
  intentionCardDesc: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 15
  },
  modalAiPreviewBox: {
    backgroundColor: '#F5F3FF',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#DDD6FE',
    marginBottom: 8
  },
  modalAiPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4
  },
  modalAiPreviewTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5',
    flex: 1
  },
  modalAiTrendPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6
  },
  modalAiTrendText: {
    fontSize: 10,
    fontWeight: '800'
  },
  modalAiPreviewSummary: {
    fontSize: 11,
    color: '#475569',
    lineHeight: 16
  },

  // Triggered Cards Intention Additions
  triggeredPillBuy: {
    backgroundColor: '#10B981'
  },
  triggeredPillMonitor: {
    backgroundColor: '#6366F1'
  },
  triggeredMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6
  },
  emailSentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6
  },
  emailSentBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D'
  },

  // Configured Alerts Additions
  intentionBadgeBuySmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6
  },
  intentionBadgeTextBuySmall: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D'
  },
  intentionBadgeMonitorSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6
  },
  intentionBadgeTextMonitorSmall: {
    fontSize: 10,
    fontWeight: '700',
    color: '#4F46E5'
  },
  alertAiBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 8,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0'
  },
  alertAiHeaderBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  alertAiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  alertAiBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5'
  },
  alertAiDetails: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0'
  },
  alertAiSummary: {
    fontSize: 11,
    color: '#334155',
    lineHeight: 15
  },
  alertAiRec: {
    fontSize: 11,
    color: '#4338CA',
    marginTop: 4,
    fontWeight: '600',
    lineHeight: 15
  },
  alertEmailStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4
  },
  alertEmailStatusText: {
    fontSize: 10,
    color: '#059669',
    fontWeight: '600'
  },

  // Modal Stock Helpers
  modalStockHint: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 6,
    marginBottom: 12,
    lineHeight: 16
  },
  pillRowWrapper: {
    marginBottom: 14
  },
  pillRowScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 12
  },

  // Equities Section Switcher & Directory Explorer
  stockSectionHeader: {
    marginTop: 20,
    marginBottom: 12
  },
  stockSectionSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 10
  },
  stockTabSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 3,
    gap: 4
  },
  stockTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 9
  },
  stockTabBtnActive: {
    backgroundColor: Colors.purple.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2
  },
  stockTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B'
  },
  stockTabTextActive: {
    color: '#FFFFFF'
  },
  watchlistBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EEF2FF',
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E0E7FF'
  },
  watchlistBannerText: {
    flex: 1,
    fontSize: 12.5,
    color: '#4338CA',
    lineHeight: 17
  },
  allStocksContainer: {
    gap: 12
  },
  twelveDataNoticeBox: {
    backgroundColor: '#F0FDFA',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#CCFBF1'
  },
  twelveDataNoticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4
  },
  twelveDataNoticeTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0D9488'
  },
  twelveDataNoticeText: {
    fontSize: 12,
    color: '#134E4A',
    lineHeight: 17
  },
  stockSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  stockSearchInputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    height: 44
  },
  stockSearchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    paddingVertical: 0
  },
  stockSearchBtn: {
    backgroundColor: Colors.purple.primary,
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stockSearchBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13.5
  },
  exchangeChipsScroll: {
    flexGrow: 0
  },
  exchangeChipsContent: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2
  },
  exchangeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0'
  },
  exchangeChipActive: {
    backgroundColor: '#EDE9FE',
    borderColor: Colors.purple.primary
  },
  exchangeChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B'
  },
  exchangeChipTextActive: {
    color: Colors.purple.primary,
    fontWeight: '800'
  },
  allStocksStatusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2
  },
  allStocksCountText: {
    fontSize: 12.5,
    color: '#64748B'
  },
  allStocksPageIndicator: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B'
  },
  allStocksLoadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 10
  },
  allStocksLoadingText: {
    fontSize: 13,
    color: '#64748B'
  },
  emptyStockResults: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 16
  },
  emptyStockResultsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 8
  },
  emptyStockResultsSub: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18
  },
  stockExchangeTag: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6
  },
  stockExchangeTagText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.purple.primary
  },
  stockMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2
  },
  stockMetaItem: {
    fontSize: 11.5,
    color: '#64748B'
  },
  stockMetaBullet: {
    fontSize: 10,
    color: '#94A3B8'
  },
  stockSetAlertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FAF5FF',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E9D5FF'
  },
  stockSetAlertPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.purple.primary
  },
  paginationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    paddingVertical: 6
  },
  pageNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10
  },
  pageNavBtnDisabled: {
    opacity: 0.4
  },
  pageNavBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A'
  },
  pageNavBtnTextDisabled: {
    color: '#94A3B8'
  },
  paginationSummary: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B'
  }
});
