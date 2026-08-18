import React, {useState, useMemo, useRef} from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  FlatList,
  TouchableOpacity,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  ScrollView,
  Animated,
} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import {useInventory} from '../context/InventoryContext';
import {CATEGORY_COLORS, Item} from '../types';
import CameraScannerModal from '../components/CameraScannerModal';

const SwipeHandle = ({onDismiss}: {onDismiss: () => void}) => {
  const translateY = useRef(new Animated.Value(0)).current;
  const pan = Gesture.Pan()
    .activeOffsetY([0, 10])
    .onUpdate(e => {
      if (e.translationY > 0) {
        translateY.setValue(e.translationY);
      }
    })
    .onEnd(e => {
      if (e.translationY > 80) {
        Animated.timing(translateY, {
          toValue: 400,
          duration: 150,
          useNativeDriver: true,
        }).start(() => {
          translateY.setValue(0);
          onDismiss();
        });
      } else {
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      }
    });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.modalHandleWrapper, {transform: [{translateY}]}]}>
        <View style={styles.modalHandle} />
        <Text style={styles.swipeHint}>Drag down to close</Text>
      </Animated.View>
    </GestureDetector>
  );
};

const StockBadge = ({count, minThreshold = 5}: {count: number; minThreshold?: number}) => {
  const isLow = count > 0 && count < minThreshold;
  const isOut = count === 0;
  const color = isOut ? '#D93025' : isLow ? '#D93025' : '#1E8E3E';
  const label = isOut ? 'Out of Stock' : isLow ? `Low Stock: ${count} left` : `${count} in stock`;
  return (
    <View style={[styles.stockBadge, {backgroundColor: color + '18'}]}>
      <View style={[styles.stockDot, {backgroundColor: color}]} />
      <Text style={[styles.stockText, {color}]}>{label}</Text>
    </View>
  );
};

type ModalView = 'details' | 'stock' | 'edit';

const InventoryScreen = () => {
  const insets = useSafeAreaInsets();
  const {inventory, loading, addItem, updateItem, deleteItem, updateStock} = useInventory();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [addModalVisible, setAddModalVisible] = useState(false);
  const [detailItem, setDetailItem] = useState<Item | null>(null);
  const [modalView, setModalView] = useState<ModalView>('details');

  const [formName, setFormName] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formStock, setFormStock] = useState('');

  const [stockMode, setStockMode] = useState<'IN' | 'OUT'>('IN');
  const [stockQty, setStockQty] = useState('');
  const [stockNote, setStockNote] = useState('');

  const [editName, setEditName] = useState('');
  const [editSku, setEditSku] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editMinThreshold, setEditMinThreshold] = useState('5');

  const [formMinThreshold, setFormMinThreshold] = useState('5');

  const [scannerVisible, setScannerVisible] = useState(false);
  const [scannerMode, setScannerMode] = useState<'search' | 'addSku' | 'editSku'>('search');

  const categories = useMemo(() => {
    const cats = new Set(inventory.map(i => i.category));
    return ['All', ...Array.from(cats).sort()];
  }, [inventory]);

  const metrics = useMemo(() => {
    const totalSkus = inventory.length;
    const totalStock = inventory.reduce((sum, i) => sum + i.stockCount, 0);
    const lowStock = inventory.filter(i => i.stockCount > 0 && i.stockCount < i.minThreshold).length;
    return {totalSkus, totalStock, lowStock};
  }, [inventory]);

  const resetAddForm = () => {
    setFormName('');
    setFormSku('');
    setFormCategory('');
    setFormStock('');
    setFormMinThreshold('5');
  };

  const openDetail = (item: Item) => {
    setDetailItem(item);
    setModalView('details');
  };

  const openStockView = () => {
    if (!detailItem) {return;}
    setStockMode('IN');
    setStockQty('');
    setStockNote('');
    setModalView('stock');
  };

  const openEditView = () => {
    if (!detailItem) {return;}
    setEditName(detailItem.name);
    setEditSku(detailItem.sku);
    setEditCategory(detailItem.category);
    setEditMinThreshold(String(detailItem.minThreshold));
    setModalView('edit');
  };

  const closeDetail = () => {
    setDetailItem(null);
    setModalView('details');
  };

  const openScanner = (mode: 'search' | 'addSku' | 'editSku') => {
    setScannerMode(mode);
    setScannerVisible(true);
  };

  const handleScanResult = (code: string) => {
    setScannerVisible(false);
    if (scannerMode === 'search') {
      const match = inventory.find(i => i.sku.toLowerCase() === code.toLowerCase());
      if (match) {
        openDetail(match);
      } else {
        setSearch(code);
        Alert.alert('No Match', `No item matching SKU "${code}" found. Showing search results.`);
      }
    } else if (scannerMode === 'addSku') {
      setFormSku(code);
    } else if (scannerMode === 'editSku') {
      setEditSku(code);
    }
  };

  const handleAddSave = () => {
    if (!formName.trim()) {
      Alert.alert('Validation', 'Item name is required.');
      return;
    }
    if (!formSku.trim()) {
      Alert.alert('Validation', 'SKU is required.');
      return;
    }
    addItem({
      name: formName.trim(),
      sku: formSku.trim(),
      category: formCategory.trim() || 'Uncategorized',
      stockCount: parseInt(formStock, 10) || 0,
      minThreshold: parseInt(formMinThreshold, 10) || 5,
    });
    resetAddForm();
    setAddModalVisible(false);
  };

  const handleStockConfirm = () => {
    if (!detailItem) {return;}
    const qty = parseInt(stockQty, 10);
    if (!qty || qty <= 0) {
      Alert.alert('Validation', 'Enter a valid quantity greater than 0.');
      return;
    }
    if (stockMode === 'OUT' && qty > detailItem.stockCount) {
      Alert.alert(
        'Insufficient Stock',
        `Cannot remove ${qty} units. Only ${detailItem.stockCount} in stock.`,
      );
      return;
    }
    const success = updateStock(detailItem.id, stockMode, qty, stockNote);
    if (!success) {
      Alert.alert('Error', 'Failed to update stock.');
      return;
    }
    const label = stockMode === 'IN' ? 'Stock In' : 'Stock Out';
    Alert.alert('Updated', `${label}: ${qty} x "${detailItem.name}"`);
    setDetailItem({...detailItem, stockCount: stockMode === 'IN' ? detailItem.stockCount + qty : detailItem.stockCount - qty});
    setModalView('details');
  };

  const handleEditSave = () => {
    if (!detailItem) {return;}
    if (!editName.trim()) {
      Alert.alert('Validation', 'Item name is required.');
      return;
    }
    if (!editSku.trim()) {
      Alert.alert('Validation', 'SKU is required.');
      return;
    }
    updateItem(detailItem.id, {
      name: editName.trim(),
      sku: editSku.trim(),
      category: editCategory.trim() || 'Uncategorized',
      minThreshold: parseInt(editMinThreshold, 10) || 5,
    });
    setDetailItem({...detailItem, name: editName.trim(), sku: editSku.trim(), category: editCategory.trim() || 'Uncategorized', minThreshold: parseInt(editMinThreshold, 10) || 5});
    Alert.alert('Updated', 'Item details saved.');
    setModalView('details');
  };

  const handleDelete = () => {
    if (!detailItem) {return;}
    Alert.alert(
      'Delete Item',
      `Are you sure you want to delete "${detailItem.name}"?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteItem(detailItem.id);
            closeDetail();
          },
        },
      ],
    );
  };

  const filtered = inventory.filter(item => {
    const query = search.toLowerCase();
    const matchesSearch =
      !query ||
      item.name.toLowerCase().includes(query) ||
      item.sku.toLowerCase().includes(query);
    const isLowStockFilter = selectedCategory === 'Low Stock';
    const matchesCategory =
      isLowStockFilter || selectedCategory === 'All' || item.category === selectedCategory;
    const matchesLowStock =
      !isLowStockFilter || (item.stockCount > 0 && item.stockCount < item.minThreshold);
    return matchesSearch && matchesCategory && matchesLowStock;
  });

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor="#F8F9FA" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1A73E8" />
          <Text style={styles.loadingText}>Loading inventory...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F9FA" />

      <View style={[styles.headerSection, {paddingTop: 16}]}>
        <Text style={styles.title}>True Inventory</Text>
        <Text style={styles.subtitle}>{inventory.length} items</Text>
      </View>

      <View style={styles.metricsBar}>
        <View style={styles.metricCard}>
          <Text style={styles.metricValue}>{metrics.totalSkus}</Text>
          <Text style={styles.metricLabel}>Total SKUs</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricCard}>
          <Text style={styles.metricValue}>{metrics.totalStock}</Text>
          <Text style={styles.metricLabel}>Total Stock</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricCard}>
          <Text style={[styles.metricValue, metrics.lowStock > 0 && {color: '#D93025'}]}>{metrics.lowStock}</Text>
          <Text style={[styles.metricLabel, metrics.lowStock > 0 && {color: '#D93025'}]}>Low Stock</Text>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or SKU..."
          placeholderTextColor="#9AA0A6"
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} style={styles.clearButton} activeOpacity={0.6}>
            <Text style={styles.clearButtonText}>✕</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.scanButton}
          onPress={() => openScanner('search')}
          activeOpacity={0.6}>
          <Text style={styles.scanButtonText}>📷</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.chipsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}>
          {categories.map(cat => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setSelectedCategory(cat)}
                activeOpacity={0.7}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            style={[styles.chip, selectedCategory === 'Low Stock' && styles.chipLowStock]}
            onPress={() => setSelectedCategory(selectedCategory === 'Low Stock' ? 'All' : 'Low Stock')}
            activeOpacity={0.7}>
            <Text style={[styles.chipText, selectedCategory === 'Low Stock' && styles.chipLowStockText]}>
              Low Stock {metrics.lowStock > 0 ? `(${metrics.lowStock})` : ''}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        renderItem={({item}) => {
          const cat = CATEGORY_COLORS[item.category] ?? {bg: '#F1F3F4', text: '#5F6368'};
          return (
            <TouchableOpacity
              style={styles.card}
              onPress={() => openDetail(item)}
              activeOpacity={0.7}>
              <View style={styles.cardTop}>
                <Text style={styles.itemName} numberOfLines={1}>
                  {item.name}
                </Text>
                <StockBadge count={item.stockCount} minThreshold={item.minThreshold} />
              </View>
              <View style={styles.cardMeta}>
                <View style={styles.skuTag}>
                  <Text style={styles.skuText}>{item.sku}</Text>
                </View>
                <View style={[styles.categoryBadge, {backgroundColor: cat.bg}]}>
                  <Text style={[styles.categoryText, {color: cat.text}]}>
                    {item.category}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ItemSeparatorComponent={() => <View style={{height: 10}} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📦</Text>
            <Text style={styles.emptyTitle}>No items found</Text>
            <Text style={styles.emptySubtitle}>
              {search
                ? `No results for "${search}"`
                : selectedCategory === 'Low Stock'
                ? 'No low stock items'
                : `No items in "${selectedCategory}"`}
            </Text>
          </View>
        }
      />

      {/* Item Details Modal */}
      <Modal
        visible={!!detailItem && modalView === 'details'}
        transparent
        animationType="slide"
        onRequestClose={closeDetail}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={closeDetail} />
          <View style={styles.modalContent}>
            <SwipeHandle onDismiss={closeDetail} />
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {detailItem && (
                <>
                  <Text style={styles.modalTitle}>{detailItem.name}</Text>
                  <View style={styles.detailInfo}>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>SKU</Text>
                      <Text style={styles.detailValue}>{detailItem.sku}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Category</Text>
                      <Text style={styles.detailValue}>{detailItem.category}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Stock</Text>
                      <Text style={[styles.detailValue, {
                        color: detailItem.stockCount === 0 ? '#D93025' : detailItem.stockCount < detailItem.minThreshold ? '#D93025' : '#1E8E3E',
                      }]}>{detailItem.stockCount} units</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Low Stock Threshold</Text>
                      <Text style={styles.detailValue}>{detailItem.minThreshold}</Text>
                    </View>
                  </View>

                  <View style={styles.detailActions}>
                    <TouchableOpacity
                      style={styles.detailActionPrimary}
                      onPress={openStockView}
                      activeOpacity={0.7}>
                      <Text style={styles.detailActionPrimaryText}>Stock In / Stock Out</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.detailActionSecondary}
                      onPress={openEditView}
                      activeOpacity={0.7}>
                      <Text style={styles.detailActionSecondaryText}>Edit Item</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.detailActionDanger}
                      onPress={handleDelete}
                      activeOpacity={0.7}>
                      <Text style={styles.detailActionDangerText}>Delete Item</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.detailActionClose}
                      onPress={closeDetail}
                      activeOpacity={0.7}>
                      <Text style={styles.detailActionCloseText}>Close</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Stock In/Out Modal */}
      <Modal
        visible={!!detailItem && modalView === 'stock'}
        transparent
        animationType="slide"
        onRequestClose={() => setModalView('details')}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setModalView('details')} />
          <View style={styles.modalContent}>
            <SwipeHandle onDismiss={() => setModalView('details')} />
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>Update Stock</Text>
              {detailItem && (
                <View style={styles.stockModalInfo}>
                  <Text style={styles.stockModalName}>{detailItem.name}</Text>
                  <Text style={styles.stockModalSku}>{detailItem.sku}</Text>
                  <View style={styles.stockModalCurrent}>
                    <Text style={styles.stockModalCurrentLabel}>Current Stock</Text>
                    <Text style={styles.stockModalCurrentValue}>{detailItem.stockCount}</Text>
                  </View>
                </View>
              )}
              <Text style={styles.inputLabel}>Operation</Text>
              <View style={styles.modeToggle}>
                <TouchableOpacity
                  style={[styles.modeButton, stockMode === 'IN' && styles.modeButtonActive]}
                  onPress={() => setStockMode('IN')}
                  activeOpacity={0.7}>
                  <Text style={[styles.modeText, stockMode === 'IN' && styles.modeTextActive]}>Stock In</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modeButton, stockMode === 'OUT' && styles.modeButtonDanger]}
                  onPress={() => setStockMode('OUT')}
                  activeOpacity={0.7}>
                  <Text style={[styles.modeText, stockMode === 'OUT' && styles.modeTextActive]}>Stock Out</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.inputLabel}>Quantity *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Enter quantity"
                placeholderTextColor="#9AA0A6"
                value={stockQty}
                onChangeText={setStockQty}
                keyboardType="numeric"
              />
              <Text style={styles.inputLabel}>Notes / Reference (optional)</Text>
              <TextInput
                style={[styles.textInput, {height: 60, textAlignVertical: 'top'}]}
                placeholder="e.g. Received shipment"
                placeholderTextColor="#9AA0A6"
                value={stockNote}
                onChangeText={setStockNote}
                multiline
              />
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setModalView('details')}
                  activeOpacity={0.7}>
                  <Text style={styles.cancelButtonText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveButton, stockMode === 'OUT' && {backgroundColor: '#D93025'}]}
                  onPress={handleStockConfirm}
                  activeOpacity={0.7}>
                  <Text style={styles.saveButtonText}>Confirm</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit Item Modal */}
      <Modal
        visible={!!detailItem && modalView === 'edit'}
        transparent
        animationType="slide"
        onRequestClose={() => setModalView('details')}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setModalView('details')} />
          <View style={styles.modalContent}>
            <SwipeHandle onDismiss={() => setModalView('details')} />
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>Edit Item</Text>
              <Text style={styles.inputLabel}>Item Name *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Item name"
                placeholderTextColor="#9AA0A6"
                value={editName}
                onChangeText={setEditName}
              />
              <Text style={styles.inputLabel}>SKU *</Text>
              <View style={styles.skuInputRow}>
                <TextInput
                  style={[styles.textInput, {flex: 1}]}
                  placeholder="SKU"
                  placeholderTextColor="#9AA0A6"
                  value={editSku}
                  onChangeText={setEditSku}
                  autoCapitalize="characters"
                />
                <TouchableOpacity
                  style={styles.skuScanBtn}
                  onPress={() => openScanner('editSku')}
                  activeOpacity={0.7}>
                  <Text style={styles.skuScanBtnText}>📷 Scan</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.inputLabel}>Category</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Category"
                placeholderTextColor="#9AA0A6"
                value={editCategory}
                onChangeText={setEditCategory}
              />
              <Text style={styles.inputLabel}>Low Stock Threshold</Text>
              <TextInput
                style={styles.textInput}
                placeholder="5"
                placeholderTextColor="#9AA0A6"
                value={editMinThreshold}
                onChangeText={setEditMinThreshold}
                keyboardType="numeric"
              />
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setModalView('details')}
                  activeOpacity={0.7}>
                  <Text style={styles.cancelButtonText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleEditSave}
                  activeOpacity={0.7}>
                  <Text style={styles.saveButtonText}>Save Changes</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Add Item Modal */}
      <Modal
        visible={addModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => { resetAddForm(); setAddModalVisible(false); }}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => { resetAddForm(); setAddModalVisible(false); }}
          />
          <View style={styles.modalContent}>
            <SwipeHandle onDismiss={() => { resetAddForm(); setAddModalVisible(false); }} />
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>Add New Item</Text>
              <Text style={styles.inputLabel}>Item Name *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Wireless Keyboard"
                placeholderTextColor="#9AA0A6"
                value={formName}
                onChangeText={setFormName}
              />
              <Text style={styles.inputLabel}>SKU *</Text>
              <View style={styles.skuInputRow}>
                <TextInput
                  style={[styles.textInput, {flex: 1}]}
                  placeholder="e.g. WK-3050"
                  placeholderTextColor="#9AA0A6"
                  value={formSku}
                  onChangeText={setFormSku}
                  autoCapitalize="characters"
                />
                <TouchableOpacity
                  style={styles.skuScanBtn}
                  onPress={() => openScanner('addSku')}
                  activeOpacity={0.7}>
                  <Text style={styles.skuScanBtnText}>📷 Scan</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.inputLabel}>Category</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Electronics"
                placeholderTextColor="#9AA0A6"
                value={formCategory}
                onChangeText={setFormCategory}
              />
              <Text style={styles.inputLabel}>Initial Stock Count</Text>
              <TextInput
                style={styles.textInput}
                placeholder="0"
                placeholderTextColor="#9AA0A6"
                value={formStock}
                onChangeText={setFormStock}
                keyboardType="numeric"
              />
              <Text style={styles.inputLabel}>Low Stock Threshold</Text>
              <TextInput
                style={styles.textInput}
                placeholder="5"
                placeholderTextColor="#9AA0A6"
                value={formMinThreshold}
                onChangeText={setFormMinThreshold}
                keyboardType="numeric"
              />
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => { resetAddForm(); setAddModalVisible(false); }}
                  activeOpacity={0.7}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleAddSave}
                  activeOpacity={0.7}>
                  <Text style={styles.saveButtonText}>Save Item</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <TouchableOpacity
        style={[styles.fab, {bottom: 24 + insets.bottom}]}
        onPress={() => setAddModalVisible(true)}
        activeOpacity={0.8}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <CameraScannerModal
        visible={scannerVisible}
        onScan={handleScanResult}
        onClose={() => setScannerVisible(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#F8F9FA'},
  loadingContainer: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  loadingText: {marginTop: 12, fontSize: 15, color: '#5F6368'},
  headerSection: {paddingHorizontal: 20, paddingBottom: 4},
  title: {fontSize: 28, fontWeight: 'bold', color: '#1A1A2E'},
  subtitle: {fontSize: 14, color: '#5F6368', marginTop: 2},
  metricsBar: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    marginHorizontal: 16, marginTop: 12, borderRadius: 14, paddingVertical: 14,
    borderWidth: 1, borderColor: '#E8EAED', shadowColor: '#000',
    shadowOffset: {width: 0, height: 1}, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  metricCard: {flex: 1, alignItems: 'center'},
  metricValue: {fontSize: 22, fontWeight: '800', color: '#1A1A2E'},
  metricLabel: {fontSize: 11, fontWeight: '600', color: '#9AA0A6', marginTop: 2, textTransform: 'uppercase', letterSpacing: 0.3},
  metricDivider: {width: 1, height: 28, backgroundColor: '#E8EAED'},
  fab: {
    position: 'absolute', right: 20, width: 56, height: 56,
    borderRadius: 28, backgroundColor: '#1A73E8', justifyContent: 'center',
    alignItems: 'center', shadowColor: '#1A73E8', shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3, shadowRadius: 6, elevation: 6,
  },
  fabText: {fontSize: 28, fontWeight: '500', color: '#FFFFFF', lineHeight: 30},
  searchContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    marginHorizontal: 16, marginTop: 12, marginBottom: 8, borderRadius: 12,
    paddingHorizontal: 14, height: 48, borderWidth: 1, borderColor: '#E0E0E0',
  },
  searchIcon: {fontSize: 16, marginRight: 8},
  searchInput: {flex: 1, fontSize: 15, color: '#1A1A2E', padding: 0},
  clearButton: {
    width: 24, height: 24, borderRadius: 12, backgroundColor: '#E8EAED',
    justifyContent: 'center', alignItems: 'center', marginLeft: 8,
  },
  clearButtonText: {fontSize: 12, fontWeight: '700', color: '#5F6368', lineHeight: 14},
  scanButton: {
    width: 36, height: 36, borderRadius: 8, backgroundColor: '#F1F3F4',
    justifyContent: 'center', alignItems: 'center', marginLeft: 8,
  },
  scanButtonText: {fontSize: 16},
  skuInputRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
  skuScanBtn: {
    backgroundColor: '#1A73E8', paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: 10, justifyContent: 'center', alignItems: 'center',
  },
  skuScanBtnText: {fontSize: 13, fontWeight: '700', color: '#FFFFFF'},
  chipsContainer: {marginBottom: 8},
  chipsScroll: {paddingHorizontal: 16, gap: 8},
  chip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E0E0E0',
  },
  chipActive: {backgroundColor: '#1A73E8', borderColor: '#1A73E8'},
  chipLowStock: {backgroundColor: '#FCEAE9', borderColor: '#D93025'},
  chipLowStockText: {color: '#D93025'},
  chipText: {fontSize: 13, fontWeight: '600', color: '#5F6368'},
  chipTextActive: {color: '#FFFFFF'},
  list: {paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24},
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: '#E8EAED', shadowColor: '#000',
    shadowOffset: {width: 0, height: 1}, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  cardTop: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10},
  itemName: {fontSize: 17, fontWeight: '700', color: '#1A1A2E', flex: 1, marginRight: 10},
  stockBadge: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20},
  stockDot: {width: 7, height: 7, borderRadius: 4, marginRight: 5},
  stockText: {fontSize: 12, fontWeight: '600'},
  cardMeta: {flexDirection: 'row', alignItems: 'center', gap: 8},
  skuTag: {backgroundColor: '#F1F3F4', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6},
  skuText: {fontSize: 12, fontWeight: '600', color: '#5F6368', fontFamily: 'monospace'},
  categoryBadge: {paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6},
  categoryText: {fontSize: 12, fontWeight: '600'},
  emptyContainer: {alignItems: 'center', paddingTop: 48, paddingHorizontal: 32},
  emptyIcon: {fontSize: 48, marginBottom: 12},
  emptyTitle: {fontSize: 18, fontWeight: '700', color: '#1A1A2E', marginBottom: 6},
  emptySubtitle: {fontSize: 14, color: '#9AA0A6', textAlign: 'center'},
  modalOverlay: {flex: 1, justifyContent: 'flex-end'},
  modalBackdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.4)'},
  modalContent: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingHorizontal: 24, paddingTop: 8, paddingBottom: 32,
  },
  modalHandleWrapper: {alignItems: 'center', paddingVertical: 8, marginBottom: 4},
  modalHandle: {width: 36, height: 4, borderRadius: 2, backgroundColor: '#DADCE0'},
  swipeHint: {fontSize: 11, color: '#B0B0B0', marginTop: 4},
  modalTitle: {fontSize: 20, fontWeight: '700', color: '#1A1A2E', marginBottom: 16},
  inputLabel: {fontSize: 13, fontWeight: '600', color: '#5F6368', marginBottom: 6, marginTop: 10},
  textInput: {
    backgroundColor: '#F8F9FA', borderWidth: 1, borderColor: '#E0E0E0',
    borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#1A1A2E',
  },
  modalActions: {flexDirection: 'row', gap: 12, marginTop: 20},
  cancelButton: {
    flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 10,
    borderWidth: 1, borderColor: '#DADCE0',
  },
  cancelButtonText: {fontSize: 15, fontWeight: '600', color: '#5F6368'},
  saveButton: {flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 10, backgroundColor: '#1A73E8'},
  saveButtonText: {fontSize: 15, fontWeight: '700', color: '#FFFFFF'},

  detailInfo: {
    backgroundColor: '#F8F9FA', borderRadius: 12, padding: 16, marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 6,
  },
  detailLabel: {fontSize: 14, color: '#5F6368'},
  detailValue: {fontSize: 15, fontWeight: '600', color: '#1A1A2E'},
  detailActions: {marginTop: 12, gap: 10},
  detailActionPrimary: {
    alignItems: 'center', paddingVertical: 14, borderRadius: 10,
    backgroundColor: '#1A73E8',
  },
  detailActionPrimaryText: {fontSize: 15, fontWeight: '700', color: '#FFFFFF'},
  detailActionSecondary: {
    alignItems: 'center', paddingVertical: 14, borderRadius: 10,
    backgroundColor: '#F1F3F4', borderWidth: 1, borderColor: '#E0E0E0',
  },
  detailActionSecondaryText: {fontSize: 15, fontWeight: '600', color: '#1A1A2E'},
  detailActionDanger: {
    alignItems: 'center', paddingVertical: 14, borderRadius: 10,
    backgroundColor: '#FCEAE9', borderWidth: 1, borderColor: '#F5C6CB',
  },
  detailActionDangerText: {fontSize: 15, fontWeight: '600', color: '#D93025'},
  detailActionClose: {
    alignItems: 'center', paddingVertical: 12, borderRadius: 10,
  },
  detailActionCloseText: {fontSize: 14, fontWeight: '600', color: '#9AA0A6'},

  stockModalInfo: {
    backgroundColor: '#F8F9FA', borderRadius: 12, padding: 16, marginBottom: 12,
  },
  stockModalName: {fontSize: 16, fontWeight: '700', color: '#1A1A2E'},
  stockModalSku: {fontSize: 13, color: '#5F6368', fontFamily: 'monospace', marginTop: 2},
  stockModalCurrent: {flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 8},
  stockModalCurrentLabel: {fontSize: 13, color: '#5F6368'},
  stockModalCurrentValue: {fontSize: 28, fontWeight: '800', color: '#1A1A2E'},
  modeToggle: {flexDirection: 'row', gap: 10},
  modeButton: {
    flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 8,
    backgroundColor: '#F1F3F4', borderWidth: 1.5, borderColor: '#E0E0E0',
  },
  modeButtonActive: {backgroundColor: '#E6F4EA', borderColor: '#1E8E3E'},
  modeButtonDanger: {backgroundColor: '#FCEAE9', borderColor: '#D93025'},
  modeText: {fontSize: 14, fontWeight: '600', color: '#5F6368'},
  modeTextActive: {color: '#1A1A2E'},
});

export default InventoryScreen;
