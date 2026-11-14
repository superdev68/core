package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.ContactRequest;
import com.examplesimpleshop.ecommerce.entity.Contact;
import com.examplesimpleshop.ecommerce.repository.ContactRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ContactService {

    private final ContactRepository contactRepository;

    public ContactService(ContactRepository contactRepository) {
        this.contactRepository = contactRepository;
    }

    @Transactional
    public Contact createContact(ContactRequest request) {
        Contact contact = new Contact(
                request.getName().trim(),
                request.getEmail().trim(),
                request.getPhone().trim(),
                request.getMessage().trim()
        );
        return contactRepository.save(contact);
    }

    public List<Contact> getAllContacts() {
        return contactRepository.findAllByOrderByCreatedAtAsc();
    }

    public Contact getContactById(Long id) {
        return contactRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy liên hệ với id: " + id));
    }

    @Transactional
    public Contact updateStatus(Long id, String status) {
        Contact contact = getContactById(id);
        contact.setStatus(status);
        return contactRepository.save(contact);
    }

    @Transactional
    public void deleteContact(Long id) {
        if (!contactRepository.existsById(id)) {
            throw new IllegalArgumentException("Không tìm thấy liên hệ với id: " + id);
        }
        contactRepository.deleteById(id);
    }
}

