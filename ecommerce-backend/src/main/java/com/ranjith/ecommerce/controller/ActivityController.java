package com.ranjith.ecommerce.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ranjith.ecommerce.entity.Activity;
import com.ranjith.ecommerce.repository.ActivityRepo;

@RestController
@RequestMapping("/api/activities")
public class ActivityController {

    @Autowired
    private ActivityRepo activityRepo;

    @GetMapping
    public List<Activity> getAllActivities() {
        return activityRepo.findAll();
    }
}