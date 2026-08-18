import React from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  View,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useInventory} from '../context/InventoryContext';
import {Transaction} from '../types';

const formatDate = (ts: number) => {
  const d = new Date(ts);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} ${hours}:${mins}`;
};

const StockMovementScreen = () => {
  const {transactions, loading} = useInventory();

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor="#F8F9FA" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1A73E8" />
          <Text style={styles.loadingText}>Loading history...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F9FA" />

      <View style={styles.headerSection}>
        <Text style={styles.title}>Stock Movement</Text>
        <Text style={styles.subtitle}>{transactions.length} transactions</Text>
      </View>

      <FlatList
        data={transactions}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        renderItem={({item}: {item: Transaction}) => {
          const isIn = item.type === 'IN';
          const badgeColor = isIn ? '#1E8E3E' : '#D93025';
          const badgeBg = isIn ? '#E6F4EA' : '#FCEAE9';
          const sign = isIn ? '+' : '-';

          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.cardLeft}>
                  <View style={[styles.typeBadge, {backgroundColor: badgeBg}]}>
                    <Text style={[styles.typeText, {color: badgeColor}]}>
                      {isIn ? 'STOCK IN' : 'STOCK OUT'}
                    </Text>
                  </View>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.itemName}
                  </Text>
                </View>
                <Text style={[styles.qtyText, {color: badgeColor}]}>
                  {sign}{item.quantity}
                </Text>
              </View>

              {item.note ? (
                <Text style={styles.noteText} numberOfLines={2}>
                  {item.note}
                </Text>
              ) : null}

              <View style={styles.cardFooter}>
                <Text style={styles.dateText}>{formatDate(item.timestamp)}</Text>
              </View>
            </View>
          );
        }}
        ItemSeparatorComponent={() => <View style={{height: 10}} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyTitle}>No transactions yet</Text>
            <Text style={styles.emptySubtitle}>
              Stock changes will appear here
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#F8F9FA'},
  loadingContainer: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  loadingText: {marginTop: 12, fontSize: 15, color: '#5F6368'},
  headerSection: {paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4},
  title: {fontSize: 28, fontWeight: 'bold', color: '#1A1A2E'},
  subtitle: {fontSize: 14, color: '#5F6368', marginTop: 2},
  list: {paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24},
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: '#E8EAED', shadowColor: '#000',
    shadowOffset: {width: 0, height: 1}, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  cardTop: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  cardLeft: {flex: 1, flexDirection: 'row', alignItems: 'center', marginRight: 12},
  typeBadge: {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginRight: 10},
  typeText: {fontSize: 10, fontWeight: '700', letterSpacing: 0.5},
  itemName: {fontSize: 15, fontWeight: '600', color: '#1A1A2E', flex: 1},
  qtyText: {fontSize: 20, fontWeight: '800'},
  noteText: {
    fontSize: 13, color: '#5F6368', marginTop: 8,
    fontStyle: 'italic', lineHeight: 18,
  },
  cardFooter: {
    marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F3F4',
    flexDirection: 'row', justifyContent: 'flex-end',
  },
  dateText: {fontSize: 12, color: '#9AA0A6'},
  emptyContainer: {alignItems: 'center', paddingTop: 60},
  emptyIcon: {fontSize: 40, marginBottom: 12},
  emptyTitle: {fontSize: 17, fontWeight: '600', color: '#1A1A2E', marginBottom: 4},
  emptySubtitle: {fontSize: 14, color: '#9AA0A6'},
});

export default StockMovementScreen;
