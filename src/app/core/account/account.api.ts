import { Injectable, inject } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { Address, Vendor } from '@core/models/commerce.models';

export interface Profile {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  roles: string[];
  createdAt: string;
}

export type AddressInput = Omit<Address, 'id' | 'isDefault'> & { isDefault?: boolean };

/** Signed-in user's profile, address book, password and vendor application. */
@Injectable({ providedIn: 'root' })
export class AccountApi {
  private readonly api = inject(ApiService);

  profile() {
    return this.api.getData<Profile>('/users/me');
  }
  updateProfile(body: { fullName?: string; phone?: string }) {
    return this.api.patch<Profile>('/users/me', body);
  }
  changePassword(body: { currentPassword: string; newPassword: string }) {
    return this.api.post<void>('/auth/change-password', body);
  }

  addresses() {
    return this.api.getData<Address[]>('/users/me/addresses');
  }
  addAddress(body: AddressInput) {
    return this.api.post<Address>('/users/me/addresses', body);
  }
  updateAddress(id: string, body: Partial<AddressInput>) {
    return this.api.patch<Address>(`/users/me/addresses/${id}`, body);
  }
  deleteAddress(id: string) {
    return this.api.delete(`/users/me/addresses/${id}`);
  }

  vendorApplication() {
    return this.api.getData<Vendor>('/vendors/application');
  }
  applyAsVendor(body: { storeName: string; gstin: string; description?: string }) {
    return this.api.post<Vendor>('/vendors/apply', body);
  }
}
