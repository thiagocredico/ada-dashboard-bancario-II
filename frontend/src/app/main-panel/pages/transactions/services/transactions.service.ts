import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Transaction } from '../models/transaction.model';
import { environment } from '../../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})

export class TransactionsService {

  // A URL da nossa API do json-server
  private apiUrl = `${environment.apiUrl}/transactions`;

  constructor(private http: HttpClient) {}

  getTransactions(userId?: string | number): Observable<Transaction[]> {
    if (userId) {
      return this.http
        .get<Transaction[]>(`${this.apiUrl}?userId=${userId}`)
        .pipe(catchError(this.handleError('TRANSACTIONS.SERVICE.ERROR_FETCH_ALL')));
    }
    return this.http
      .get<Transaction[]>(`${this.apiUrl}`)
      .pipe(catchError(this.handleError('TRANSACTIONS.SERVICE.ERROR_FETCH_ALL')));
  }

  getTransactionById(id: string): Observable<Transaction> {
    return this.http
      .get<Transaction>(`${this.apiUrl}/${id}`)
      .pipe(catchError(this.handleError('TRANSACTIONS.SERVICE.ERROR_FETCH_ONE')));
  }

  createTransaction(
    transaction: Omit<Transaction, 'id'>
  ): Observable<Transaction> {
    return this.http
      .post<Transaction>(`${this.apiUrl}`, transaction)
      .pipe(catchError(this.handleError('TRANSACTIONS.SERVICE.ERROR_CREATE')));
  }

  updateTransaction(transaction: Transaction, id: string): Observable<void> {
    return this.http
      .put<void>(`${this.apiUrl}/${id}`, transaction)
      .pipe(catchError(this.handleError('TRANSACTIONS.SERVICE.ERROR_UPDATE')));
  }
  
  deleteTransaction(id: string): Observable<void> {
    // Exemplo para enviar um motivo de cancelamento junto com a requisição de DELETE
    const params = new HttpParams().set('motivo', 'cancelamento');
    return this.http
      .delete<void>(`${this.apiUrl}/${id}`, { params })
      .pipe(catchError(this.handleError('TRANSACTIONS.SERVICE.ERROR_DELETE')));
  }

  private handleError(errorKey: string) {
    return () => throwError(() => new Error(errorKey));
  }
}
