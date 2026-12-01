package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.ContactConsultServiceRequest;
import com.examplesimpleshop.ecommerce.dto.ContactRequest;
import com.examplesimpleshop.ecommerce.entity.Contact;
import com.examplesimpleshop.ecommerce.entity.ContactConsultService;
import com.examplesimpleshop.ecommerce.service.ContactService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/contacts")
@CrossOrigin(origins = "*")
public class ContactController {

    private final ContactService contactService;

    public ContactController(ContactService contactService) {
        this.contactService = contactService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Contact createContact(@Valid @RequestBody ContactRequest request) {
        return contactService.createContact(request);
    }

    @GetMapping
    public List<Contact> getAllContacts() {
        return contactService.getAllContacts();
    }

    @GetMapping("/{id}")
    public Contact getContactById(@PathVariable Long id) {
        return contactService.getContactById(id);
    }

    @PatchMapping("/{id}/status")
    public Contact updateStatus(@PathVariable Long id, @RequestParam String status) {
        return contactService.updateStatus(id, status);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteContact(@PathVariable Long id) {
        contactService.deleteContact(id);
    }

    // ================= CONSULT SERVICES =================

    @GetMapping("/services")
    public List<ContactConsultService> getConsultServices(
            @RequestParam(defaultValue = "false") boolean includeInactive) {
        return contactService.getServices(includeInactive);
    }

    @PostMapping("/services")
    @ResponseStatus(HttpStatus.CREATED)
    public ContactConsultService createConsultService(@Valid @RequestBody ContactConsultServiceRequest request) {
        return contactService.createConsultService(request);
    }

    @PutMapping("/services/{id}")
    public ContactConsultService updateConsultService(
            @PathVariable Long id,
            @Valid @RequestBody ContactConsultServiceRequest request) {
        return contactService.updateConsultService(id, request);
    }

    @DeleteMapping("/services/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteConsultService(@PathVariable Long id) {
        contactService.deleteConsultService(id);
    }
}
