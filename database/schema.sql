-- Velora Blood Bank Management System - MySQL Schema
-- Preserved from team database design

drop database if exists Blood_Bank_Management_System;
create database if not exists Blood_Bank_Management_System;
use Blood_Bank_Management_System;

create table if not exists donor (
    donor_id int primary key,
    name varchar(100) not null,
    age int check(age>=18),
    blood_group varchar(10) not null, 
    phone varchar(15) unique,
    city varchar(50) default 'Unknown',
    email varchar(100) unique
);

create table if not exists hospital (
    hospital_id int primary key,
    Address text,
    city varchar(30),
    phone char(10) unique,
    register_number int,
    contact_persson varchar(20)
);

create table if not exists recipient (
    recipient_id int primary key,
    hospital_id int,
    name varchar(100) not null,
    age int check (age >= 0),
    blood_group varchar(10) not null,
    phone varchar(15) unique,
    city varchar(50) default 'Unknown',
    gender varchar(20) not null,
    foreign key(hospital_id) references hospital (hospital_id)
);

create table if not exists blood_bank (
    bank_id int primary key auto_increment,
    bank_name varchar(100) not null,
    address varchar(200),
    city varchar(50),
    state varchar(50),
    phone varchar(15),
    email varchar(100) unique
);

create table if not exists blood_stock (
    stock_id int primary key auto_increment,
    bank_id int,
    blood_group varchar(5) not null,
    component_type varchar(50),
    units_available int default 0,
    collection_date date,
    expiry_date date,
    foreign key (bank_id) references blood_bank(bank_id)
);

create table if not exists blood_donation (
    donation_id int primary key auto_increment,
    donor_id int,
    bank_id int,
    donation_date date not null,
    blood_group varchar(3) not null,
    quantity int check (quantity<350),
    hemoglobin_level int not null,
    donation_status set('pending','done'),
    foreign key(donor_id) references donor (donor_id),
    foreign key(bank_id) references blood_bank (bank_id)
);

CREATE TABLE IF NOT EXISTS blood_request (
    request_id INT PRIMARY KEY AUTO_INCREMENT,
    recipient_id INT,
    hospital_id INT,
    blood_group ENUM('A+','A-','B+','B-','O+','O-','AB+','AB-'),
    request_date DATE NOT NULL,
    priority ENUM('High','Low'),
    request_status ENUM('Pending','Done'),
    FOREIGN KEY (recipient_id) REFERENCES recipient(recipient_id),
    FOREIGN KEY (hospital_id) REFERENCES hospital(hospital_id)
);

CREATE TABLE IF NOT EXISTS blood_transaction (
    transaction_id INT PRIMARY KEY AUTO_INCREMENT,
    request_id INT,
    stock_id INT,
    transaction_date DATE NOT NULL,
    units_issued INT NOT NULL,
    transaction_type ENUM('Donation','Issue','Transfer','Return','Discard'),
    status ENUM('Pending','Completed'),
    FOREIGN KEY (request_id) REFERENCES blood_request(request_id),
    FOREIGN KEY (stock_id) REFERENCES blood_stock(stock_id)
);

create table if not exists doctor (
    doctor_id int primary key auto_increment,
    doctor_name varchar(100) not null,
    specilization varchar(100) not null default 'general',
    hospital_id int,
    phone varchar(10) not null unique,
    email varchar(100) not null unique,
    experience int not null default 0,
    licence_number varchar(50) not null unique,
    constraint fk_doctor_hospital foreign key (hospital_id) references hospital(hospital_id),
    constraint chk_doctor_phone check (length(phone) = 10),
    constraint chk_doctor_exp check (experience >= 0)
);

create table if not exists staff (
    staff_id int primary key auto_increment,
    staff_name varchar(100) not null,
    gender varchar(10) not null,
    phone varchar(10) not null unique,
    email varchar(100) not null unique,
    address varchar(255) not null,
    role varchar(50) not null default 'helper',
    salary decimal(10, 2) not null default 15000.00,
    constraint chk_staff_gender check (gender in ('male', 'female', 'other')),
    constraint chk_staff_phone check (length(phone) = 10),
    constraint chk_staff_salary check (salary > 0)
);

create table if not exists blood_test (
    test_id int primary key auto_increment,
    donation_id int,
    donor_id int,
    blood_group varchar(5) NOT NULL,
    HIV_result varchar(20) NOT NULL,
    Hepatitis_result varchar(20) NOT NULL,
    malaria_result varchar(20) NOT NULL,
    test_date DATE NOT NULL,
    FOREIGN KEY (donation_id) REFERENCES blood_donation(donation_id),
    FOREIGN KEY (donor_id) REFERENCES donor(donor_id)
);

create table if not exists appointment (
    appointment_id int primary key auto_increment,
    donor_id int,
    bank_id int,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    purpose varchar(100) NOT NULL,
    appointment_status varchar(30) NOT NULL,
    remarks varchar(255),
    FOREIGN KEY (donor_id) REFERENCES donor(donor_id),
    FOREIGN KEY (bank_id) REFERENCES blood_bank(bank_id)
);
