# -*- coding: utf-8 -*-
"""معطياتُ مثبت رواتب الموظفين (M295): حالةُ المالك حرفياً (سكرتيرة 15,000 من 12/12 ودفعةُ 3,400) وموظفون لكل حالة. اليومُ ثابت: 23/12/2026."""
import os, sys, json, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'e2e'))
from backend import *
def emp(i, name, **kw):
    r = dict(id=i, owner_id=UID, name=name, role='secretary', doctor_id=None, is_active=True, provider_type='secretary', compensation_model='salary', monthly_salary=15000, salary_currency='SYP',
             salary_start='2026-12-12', salary_history=[], pay_cycle='month', work_schedule=None, created_at='2026-12-13T10:00:00Z', sort_order=1, share_percent=None, permissions=None, pin_hash=None, has_system_access=False)
    r.update(kw); return r
def pay(i, e, s, t, amt, at, **kw):
    r = dict(id=i, owner_id=UID, employee_id=e, provider_id=None, period_start=s, period_end=t, amount=amt, currency='SYP', paid_at=at + 'T10:00:00Z', created_at=at + 'T10:00:00Z', notes=None, payment_method='cash',
             cash_source='drawer', breakdown_salary=0, breakdown_share=0, breakdown_bonus=0); r.update(kw); return r
def mk_db():
    db = base_db()
    db.t['clinic_doctors'] += [dict(id='D1', owner_id=UID, name='د. سامر', is_owner=False, is_active=True, provider_type='doctor', share_percent=30, share_history=[], compensation_model='percentage', salary_currency='SYP', color='#7c3aed'),
                               dict(id='D2', owner_id=UID, name='د. ريم', is_owner=False, is_active=True, provider_type='doctor', share_percent=20, share_history=[], compensation_model='hybrid', monthly_salary=300, salary_currency='USD', color='#f59e0b')]
    db.t['clinic_employees'] = [
        emp('E0', 'المالك', role='owner', compensation_model=None, monthly_salary=None, salary_start=None, sort_order=0),
        emp('E1', 'علا', sort_order=1),
        emp('E2', 'براء المقدَّم', sort_order=2, provider_type='assistant', salary_start='2026-12-01'),
        emp('E3', 'هبة', sort_order=3, provider_type='accountant', salary_start=None, created_at='2026-12-10T10:00:00Z'),
        emp('E4', 'د. ريم', sort_order=4, role='doctor', doctor_id='D2', provider_type='doctor', compensation_model='hybrid', monthly_salary=300, salary_currency='USD', salary_start='2026-12-01'),
        emp('E5', 'د. سامر', sort_order=5, role='doctor', doctor_id='D1', provider_type='doctor', compensation_model='percentage', monthly_salary=None, salary_start=None),
        emp('E6', 'رائد المتروك', sort_order=6, provider_type='other', is_active=False, salary_start='2026-11-01', salary_history=[{'from': '2026-11-01', 'amount': 9000, 'cur': 'SYP'}, {'from': '2026-12-01', 'amount': 0, 'cur': 'SYP'}])]
    db.t['provider_payouts'] = [pay('p1', 'E1', '2026-12-12', '2026-12-18', 3400, '2026-12-17', notes='أسبوع أول'),
        pay('p2', 'E2', '2026-12-01', '2026-12-07', 3400, '2026-12-07'), pay('p3', 'E2', '2026-12-08', '2026-12-14', 3400, '2026-12-14'), pay('p4', 'E2', '2026-12-15', '2026-12-21', 3400, '2026-12-21'),
        pay('p5', 'E2', '2027-01-01', '2027-01-31', 5000, '2026-12-22', notes='سلفة <b>'),
        pay('p6', None, '2026-12-01', '2026-12-31', 80000, '2026-12-15', provider_id='D2'), pay('p7', None, '2026-12-01', '2026-12-31', 150, '2026-12-15', provider_id='D2', currency='USD', breakdown_salary=100, breakdown_share=30, breakdown_bonus=20),
        pay('p8', 'E6', '2026-11-01', '2026-11-30', 5000, '2026-11-30')]
    db.t['staff_deductions'] = []; db.t['staff_leaves'] = []; db.t['ledger_sessions'] = []; db.t['appointments'] = []
    return db
